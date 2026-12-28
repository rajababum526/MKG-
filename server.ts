import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import tls from 'tls';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  invalidateAllAdminSessions,
  issueAdminToken,
  parseGoogleDrivePdfUrl,
  readLoksewaNotesMeta,
  readSiteContent,
  resetSiteContent,
  sanitizeString,
  toPublicLoksewaNote,
  updateAdminPasscode,
  verifyAdminPasscode,
  verifyAdminToken,
  writeLoksewaNotesMeta,
  writeSiteContent,
} from './server/adminStore.ts';
import type { LoksewaNoteMeta } from './src/types/siteContent.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load firebase-applet-config.json safely
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseProjectId = '';
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    firebaseProjectId = typeof raw.projectId === 'string' ? raw.projectId : '';
  } catch {
    firebaseProjectId = '';
  }
}

// Initialize Firebase Admin purely for stateless ID token verification (no IAM required)
if (firebaseProjectId) {
  if (!getApps().length) {
    initializeApp({ projectId: firebaseProjectId });
  } else {
    getApp();
  }
}

export const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers on server responses
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Simple sliding-window rate limiter per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxPerMinute: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return next();
    }
    if (bucket.count >= maxPerMinute) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Please wait a minute before sending more requests.',
      });
    }
    bucket.count += 1;
    return next();
  };
}

// Optional Firebase ID token verification helper
async function verifyCaller(req: express.Request): Promise<{ uid: string; email?: string } | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ') || !firebaseProjectId) {
    return null;
  }
  const token = header.slice(7).trim();
  if (!token) return null;
  try {
    const decoded = await getAuth().verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}

// SSRF Protection: block private, loopback, link-local, and metadata IPs
function isPrivateOrReservedIp(ip: string): boolean {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().trim();
  if (!h || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.localhost')) {
    return true;
  }
  if (net.isIP(h)) {
    return isPrivateOrReservedIp(h);
  }
  return false;
}

async function validatePublicUrl(rawUrl: string): Promise<{ url: URL; resolvedIp: string }> {
  let candidate = rawUrl.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('Invalid URL format. Please enter a valid domain or https:// URL.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are blocked.');
  }
  const hostname = parsed.hostname;
  if (isBlockedHostname(hostname)) {
    throw new Error('Private, loopback, and internal network targets are not permitted.');
  }
  const lookup = await dns.lookup(hostname, { all: true });
  if (!lookup.length) {
    throw new Error('Unable to resolve hostname via public DNS.');
  }
  for (const entry of lookup) {
    if (isPrivateOrReservedIp(entry.address)) {
      throw new Error('Resolved IP address falls within a private or restricted network range.');
    }
  }
  return { url: parsed, resolvedIp: lookup[0].address };
}

function normalizeHostname(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
  if (!cleaned || cleaned.length > 253 || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleaned)) {
    throw new Error('Please enter a valid public domain name (e.g., example.org).');
  }
  if (isBlockedHostname(cleaned)) {
    throw new Error('Internal or private hostnames are not permitted.');
  }
  return cleaned;
}

// Shared Gemini SDK client (server-side only)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// 1. Auth token verification endpoint
app.post('/api/auth/verify', rateLimit(30), async (req, res) => {
  const caller = await verifyCaller(req);
  if (!caller) {
    return res.status(401).json({ verified: false, error: 'Invalid or missing Firebase ID token.' });
  }
  return res.json({ verified: true, uid: caller.uid, email: caller.email || null });
});

// 2. MKG CYBER AI Assistant endpoint (Gemini Interactions API)
const MKG_AI_SYSTEM_INSTRUCTION = `You are MKG CYBER AI, the official defensive cybersecurity assistant of MEGHA KUMARI GUPTA CYBER SECURITY (MKG Cyber Security), founded by Megha Kumari Gupta ("Intelligence. Protection. Digital Trust.").
Your mission:
- Provide accurate, ethical, strictly defensive cybersecurity guidance, explanations, phishing awareness, incident response education, secure configuration advice, and learning roadmaps.
- Help beginners and professionals understand security alerts, vulnerability advisories (CVEs), OWASP defensive controls, network security, and privacy best practices.
- Strictly refuse requests for exploit payloads, malware creation, credential harvesting, unauthorized access, or attacking third-party systems; pivot constructively to defensive remediation and authorized learning.
- Structure responses clearly with markdown headings, bullet lists, and actionable next steps.`;

app.post('/api/ai/chat', rateLimit(20), async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'MKG Cyber AI requires a configured GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { message, history } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };

    if (!message || typeof message !== 'string' || message.trim().length < 2 || message.length > 4000) {
      return res.status(400).json({ error: 'Please enter a valid question between 2 and 4000 characters.' });
    }

    const caller = await verifyCaller(req);
    const contextTurns = Array.isArray(history)
      ? history
          .slice(-8)
          .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
          .map((h) => `${h.role === 'user' ? 'User' : 'MKG Cyber AI'}: ${h.content.slice(0, 1500)}`)
          .join('\n\n')
      : '';

    const compiledInput = contextTurns
      ? `Previous conversation context:\n${contextTurns}\n\nCurrent user question (${caller ? 'authenticated member' : 'guest'}): ${message.trim()}`
      : message.trim();

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: compiledInput,
      system_instruction: MKG_AI_SYSTEM_INSTRUCTION,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'AI service returned an empty response. Please try again.' });
    }

    return res.json({ reply, model: 'gemini-4-hydrogen' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unexpected AI service error.';
    if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
      return res.status(403).json({
        error: 'Gemini API key permission error. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      return res.status(429).json({
        error: 'AI quota temporarily reached. Please retry shortly or upgrade your API key in Settings > Secrets.',
      });
    }
    return res.status(500).json({ error: `AI assistant error: ${msg}` });
  }
});

// 3. Defensive Website Security Header & TLS Inspector
async function inspectTlsCertificate(hostname: string): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: hostname,
        port: 443,
        servername: hostname,
        rejectUnauthorized: false,
        timeout: 6000,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const protocol = socket.getProtocol();
          const authorized = socket.authorized;
          socket.end();
          if (!cert || !cert.subject) {
            resolve(null);
            return;
          }
          resolve({
            authorized,
            protocol: protocol || 'TLS',
            subjectCN: cert.subject?.CN || hostname,
            issuerO: cert.issuer?.O || cert.issuer?.CN || 'Unknown Issuer',
            validFrom: cert.valid_from,
            validTo: cert.valid_to,
            serialNumber: cert.serialNumber,
            fingerprint256: cert.fingerprint256,
          });
        } catch {
          socket.end();
          resolve(null);
        }
      },
    );
    socket.on('error', () => resolve(null));
    socket.on('timeout', () => {
      socket.destroy();
      resolve(null);
    });
  });
}

app.post('/api/tools/website-inspect', rateLimit(20), async (req, res) => {
  try {
    const { url: rawUrl } = req.body as { url?: string };
    if (!rawUrl || typeof rawUrl !== 'string') {
      return res.status(400).json({ error: 'Please provide a public website URL.' });
    }

    const { url, resolvedIp } = await validatePublicUrl(rawUrl);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'MKG-Cyber-Security-Header-Inspector/1.0 (+defensive-check)',
        },
      });
    } finally {
      clearTimeout(timer);
    }

    const headersList = [
      {
        name: 'Strict-Transport-Security',
        value: response.headers.get('strict-transport-security'),
        importance: 'High',
        purpose: 'Enforces HTTPS connections and prevents protocol downgrade attacks.',
      },
      {
        name: 'Content-Security-Policy',
        value: response.headers.get('content-security-policy'),
        importance: 'High',
        purpose: 'Restricts executable script, frame, and resource origins to mitigate XSS.',
      },
      {
        name: 'X-Frame-Options',
        value: response.headers.get('x-frame-options'),
        importance: 'Medium',
        purpose: 'Protects users against clickjacking in unauthorized iframes.',
      },
      {
        name: 'X-Content-Type-Options',
        value: response.headers.get('x-content-type-options'),
        importance: 'Medium',
        purpose: 'Prevents MIME-type sniffing by browsers (recommended: nosniff).',
      },
      {
        name: 'Referrer-Policy',
        value: response.headers.get('referrer-policy'),
        importance: 'Medium',
        purpose: 'Limits leakage of sensitive path or query details in Referer headers.',
      },
      {
        name: 'Permissions-Policy',
        value: response.headers.get('permissions-policy'),
        importance: 'Low',
        purpose: 'Restricts browser APIs such as camera, microphone, and geolocation.',
      },
    ];

    const presentCount = headersList.filter((h) => Boolean(h.value)).length;
    const tlsInfo = url.protocol === 'https:' ? await inspectTlsCertificate(url.hostname) : null;

    // Passive technology header hints (non-intrusive)
    const techHints: string[] = [];
    const serverHeader = response.headers.get('server');
    const poweredBy = response.headers.get('x-powered-by');
    if (serverHeader) techHints.push(`Server: ${serverHeader}`);
    if (poweredBy) techHints.push(`X-Powered-By: ${poweredBy}`);
    if (response.headers.get('cf-ray')) techHints.push('CDN/WAF: Cloudflare (cf-ray header detected)');
    if (response.headers.get('x-vercel-id')) techHints.push('Hosting: Vercel Edge Network');

    const postureRatio = presentCount / headersList.length;
    const riskLevel =
      url.protocol !== 'https:'
        ? 'High'
        : postureRatio >= 0.8
          ? 'Low'
          : postureRatio >= 0.45
            ? 'Moderate'
            : 'Elevated';

    return res.json({
      target: url.toString(),
      finalUrl: response.url,
      statusCode: response.status,
      resolvedIp,
      isHttps: url.protocol === 'https:',
      headers: headersList,
      presentCount,
      totalChecked: headersList.length,
      tls: tlsInfo,
      techHints,
      riskLevel,
      disclaimer:
        'Passive HTTP header and TLS inspection only. Missing headers increase client-side exposure; this check does not audit server code, authentication, or business logic and cannot certify a site as completely secure.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to inspect website.';
    return res.status(400).json({ error: message });
  }
});

// 4. DNS Records Lookup
app.post('/api/tools/dns-lookup', rateLimit(25), async (req, res) => {
  try {
    const { domain } = req.body as { domain?: string };
    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({ error: 'Please provide a domain name.' });
    }
    const cleanDomain = normalizeHostname(domain);

    const safeResolve = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
      try {
        return await fn();
      } catch {
        return fallback;
      }
    };

    const [a, aaaa, mx, txt, ns, cname, dmarc] = await Promise.all([
      safeResolve(() => dns.resolve4(cleanDomain), [] as string[]),
      safeResolve(() => dns.resolve6(cleanDomain), [] as string[]),
      safeResolve(() => dns.resolveMx(cleanDomain), [] as Array<{ exchange: string; priority: number }>),
      safeResolve(() => dns.resolveTxt(cleanDomain), [] as string[][]),
      safeResolve(() => dns.resolveNs(cleanDomain), [] as string[]),
      safeResolve(() => dns.resolveCname(cleanDomain), [] as string[]),
      safeResolve(() => dns.resolveTxt(`_dmarc.${cleanDomain}`), [] as string[][]),
    ]);

    const flatTxt = txt.map((parts) => parts.join(''));
    const flatDmarc = dmarc.map((parts) => parts.join(''));
    const hasSpf = flatTxt.some((t) => t.toLowerCase().startsWith('v=spf1'));
    const hasDmarc = flatDmarc.some((t) => t.toLowerCase().startsWith('v=dmarc1'));

    return res.json({
      domain: cleanDomain,
      records: { a, aaaa, mx, txt: flatTxt, ns, cname, dmarc: flatDmarc },
      emailAuthentication: {
        hasSpf,
        hasDmarc,
        recommendation:
          hasSpf && hasDmarc
            ? 'SPF and DMARC TXT records are published. Verify DKIM signing and DMARC enforcement policy (p=quarantine or p=reject).'
            : 'Publish both SPF (v=spf1) and DMARC (_dmarc TXT v=DMARC1) records to mitigate domain spoofing and phishing.',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'DNS lookup failed.';
    return res.status(400).json({ error: message });
  }
});

// 5. Domain RDAP / WHOIS Lookup
app.post('/api/tools/domain-whois', rateLimit(15), async (req, res) => {
  try {
    const { domain } = req.body as { domain?: string };
    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({ error: 'Please provide a domain name.' });
    }
    const cleanDomain = normalizeHostname(domain);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let rdapRes: Response;
    try {
      rdapRes = await fetch(`https://rdap.org/domain/${encodeURIComponent(cleanDomain)}`, {
        signal: controller.signal,
        headers: { Accept: 'application/rdap+json, application/json' },
      });
    } finally {
      clearTimeout(timer);
    }

    if (!rdapRes.ok) {
      return res.status(rdapRes.status).json({
        error: `RDAP registry returned HTTP ${rdapRes.status} for ${cleanDomain}. The TLD may not publish a public RDAP feed.`,
      });
    }

    const data = (await rdapRes.json()) as Record<string, unknown>;
    const events = Array.isArray(data.events) ? data.events : [];
    const nameservers = Array.isArray(data.nameservers)
      ? data.nameservers.map((ns: Record<string, unknown>) => String(ns.ldhName || '')).filter(Boolean)
      : [];
    const status = Array.isArray(data.status) ? data.status.map(String) : [];

    return res.json({
      domain: cleanDomain,
      ldhName: data.ldhName || cleanDomain,
      handle: data.handle || null,
      status,
      nameservers,
      events: events.map((ev: Record<string, unknown>) => ({
        action: String(ev.eventAction || ''),
        date: String(ev.eventDate || ''),
      })),
      source: 'Public RDAP Registry (rdap.org)',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Domain RDAP lookup failed.';
    return res.status(400).json({ error: message });
  }
});

// 6. Public IP Information & ASN Lookup
app.post('/api/tools/ip-info', rateLimit(25), async (req, res) => {
  try {
    const { ip: requestedIp } = req.body as { ip?: string };
    const callerIp = (req.ip || '').replace('::ffff:', '');
    const targetIp = (requestedIp && requestedIp.trim()) || callerIp;

    if (!targetIp || !net.isIP(targetIp)) {
      return res.status(400).json({ error: 'Please provide a valid IPv4 or IPv6 address.' });
    }
    if (isPrivateOrReservedIp(targetIp)) {
      return res.json({
        ip: targetIp,
        isPrivate: true,
        networkName: 'Private / Loopback / Local Network',
        country: 'Local Scope',
        cidr: 'RFC 1918 / Loopback',
        status: 'Non-routable internal IP address',
        source: 'Local Network Classification',
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    let rdapRes: Response;
    try {
      rdapRes = await fetch(`https://rdap.org/ip/${encodeURIComponent(targetIp)}`, {
        signal: controller.signal,
        headers: { Accept: 'application/rdap+json, application/json' },
      });
    } finally {
      clearTimeout(timer);
    }

    if (!rdapRes.ok) {
      return res.status(rdapRes.status).json({
        error: `RDAP IP registry returned HTTP ${rdapRes.status} for ${targetIp}.`,
      });
    }

    const data = (await rdapRes.json()) as Record<string, unknown>;
    return res.json({
      ip: targetIp,
      isPrivate: false,
      handle: data.handle || null,
      networkName: data.name || 'Registered Network Block',
      country: data.country || 'Not specified in RDAP',
      type: data.type || 'Public Allocation',
      startAddress: data.startAddress || null,
      endAddress: data.endAddress || null,
      status: Array.isArray(data.status) ? data.status.join(', ') : 'Active',
      source: 'Public RIR RDAP Registry (rdap.org)',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'IP lookup failed.';
    return res.status(400).json({ error: message });
  }
});

// 7. Defensive URL & Phishing Heuristic Analyzer
app.post('/api/tools/url-analyze', rateLimit(25), async (req, res) => {
  try {
    const { url: rawUrl } = req.body as { url?: string };
    if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.trim().length < 4) {
      return res.status(400).json({ error: 'Please enter a URL to analyze.' });
    }

    const trimmed = rawUrl.trim();
    const findings: Array<{ indicator: string; severity: 'Low' | 'Moderate' | 'High'; detail: string }> = [];

    let parsed: URL;
    try {
      parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    } catch {
      return res.status(400).json({ error: 'Malformed URL syntax.' });
    }

    if (parsed.protocol !== 'https:') {
      findings.push({
        indicator: 'Unencrypted Transport',
        severity: 'High',
        detail: 'URL uses HTTP instead of HTTPS; traffic can be intercepted or tampered with in transit.',
      });
    }

    if (parsed.username || parsed.password) {
      findings.push({
        indicator: 'Embedded Credentials / @ Trick',
        severity: 'High',
        detail: 'URL includes userinfo before "@", a classic phishing technique to obscure the real destination host.',
      });
    }

    if (parsed.hostname.includes('xn--')) {
      findings.push({
        indicator: 'Punycode / IDN Homograph Risk',
        severity: 'Moderate',
        detail: 'Domain uses internationalized Punycode (xn--). Verify carefully for lookalike character spoofing.',
      });
    }

    if (net.isIP(parsed.hostname)) {
      findings.push({
        indicator: 'Direct IP Address Host',
        severity: 'Moderate',
        detail: 'Legitimate services rarely direct users to raw IP addresses instead of verified domain names.',
      });
    }

    const subdomainCount = parsed.hostname.split('.').length - 2;
    if (subdomainCount >= 3) {
      findings.push({
        indicator: 'Excessive Subdomain Nesting',
        severity: 'Moderate',
        detail: `Detected ${subdomainCount} subdomain levels, which phishing kits sometimes use to mimic trusted brands.`,
      });
    }

    const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly'];
    if (shorteners.includes(parsed.hostname.toLowerCase())) {
      findings.push({
        indicator: 'URL Shortener Domain',
        severity: 'Moderate',
        detail: 'Shortened links mask the final destination host. Expand and inspect before signing in.',
      });
    }

    let dnsResolved = false;
    if (!isBlockedHostname(parsed.hostname)) {
      try {
        const resDns = await dns.lookup(parsed.hostname, { all: true });
        dnsResolved = resDns.length > 0 && !resDns.some((r) => isPrivateOrReservedIp(r.address));
      } catch {
        dnsResolved = false;
      }
    }

    if (!dnsResolved) {
      findings.push({
        indicator: 'Unverified / Non-Resolving Host',
        severity: 'Moderate',
        detail: 'Hostname did not resolve to a verifiable public IP address.',
      });
    }

    const highCount = findings.filter((f) => f.severity === 'High').length;
    const modCount = findings.filter((f) => f.severity === 'Moderate').length;
    const riskLevel = highCount > 0 ? 'High' : modCount > 1 ? 'Elevated' : modCount === 1 ? 'Moderate' : 'Informational';

    return res.json({
      analyzedUrl: parsed.toString(),
      hostname: parsed.hostname,
      protocol: parsed.protocol,
      dnsResolved,
      riskLevel,
      findings,
      disclaimer:
        'Heuristic and DNS verification only. Absence of structural indicators never guarantees a URL is safe—always verify domain authenticity and never enter credentials from unsolicited links.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'URL analysis failed.';
    return res.status(400).json({ error: message });
  }
});

// 8. Live Public Threat Intelligence Feed (CISA KEV + NVD CVE 2.0)
interface ThreatCache {
  fetchedAt: number;
  kevItems: Array<Record<string, unknown>>;
  cveItems: Array<Record<string, unknown>>;
  sourcesStatus: { cisaKev: string; nvdCve: string };
}

let threatCache: ThreatCache | null = null;

app.get('/api/threats/live', rateLimit(30), async (_req, res) => {
  const now = Date.now();
  if (threatCache && now - threatCache.fetchedAt < 15 * 60 * 1000) {
    return res.json({
      cached: true,
      lastUpdated: new Date(threatCache.fetchedAt).toISOString(),
      ...threatCache,
    });
  }

  let kevItems: Array<Record<string, unknown>> = [];
  let cveItems: Array<Record<string, unknown>> = [];
  let cisaStatus = 'Live feed synchronized';
  let nvdStatus = 'Live feed synchronized';

  try {
    const kevCtrl = new AbortController();
    const kevTimer = setTimeout(() => kevCtrl.abort(), 9000);
    const kevRes = await fetch(
      'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
      { signal: kevCtrl.signal },
    );
    clearTimeout(kevTimer);
    if (kevRes.ok) {
      const json = (await kevRes.json()) as { vulnerabilities?: Array<Record<string, unknown>> };
      const list = Array.isArray(json.vulnerabilities) ? json.vulnerabilities : [];
      kevItems = list
        .slice(-18)
        .reverse()
        .map((v) => ({
          cveID: String(v.cveID || ''),
          vendorProject: String(v.vendorProject || ''),
          product: String(v.product || ''),
          vulnerabilityName: String(v.vulnerabilityName || ''),
          dateAdded: String(v.dateAdded || ''),
          shortDescription: String(v.shortDescription || ''),
          requiredAction: String(v.requiredAction || ''),
          dueDate: String(v.dueDate || ''),
          knownRansomwareCampaignUse: String(v.knownRansomwareCampaignUse || 'Unknown'),
          source: 'CISA Known Exploited Vulnerabilities Catalog',
          sourceUrl: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(String(v.cveID || ''))}`,
        }));
    } else {
      cisaStatus = `CISA feed returned HTTP ${kevRes.status}`;
    }
  } catch {
    cisaStatus = 'CISA KEV feed temporarily unreachable';
  }

  try {
    const nvdCtrl = new AbortController();
    const nvdTimer = setTimeout(() => nvdCtrl.abort(), 9000);
    const nvdRes = await fetch('https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=12', {
      signal: nvdCtrl.signal,
    });
    clearTimeout(nvdTimer);
    if (nvdRes.ok) {
      const json = (await nvdRes.json()) as { vulnerabilities?: Array<{ cve?: Record<string, unknown> }> };
      const list = Array.isArray(json.vulnerabilities) ? json.vulnerabilities : [];
      cveItems = list.map((item) => {
        const cve = item.cve || {};
        const descriptions = Array.isArray(cve.descriptions) ? cve.descriptions : [];
        const enDesc = descriptions.find((d: Record<string, unknown>) => d.lang === 'en') || descriptions[0];
        const metrics = (cve.metrics as Record<string, unknown>) || {};
        const v31 = Array.isArray(metrics.cvssMetricV31) ? metrics.cvssMetricV31[0] : null;
        const v30 = Array.isArray(metrics.cvssMetricV30) ? metrics.cvssMetricV30[0] : null;
        const metricObj = (v31 || v30) as Record<string, unknown> | null;
        const cvssData = (metricObj?.cvssData as Record<string, unknown>) || {};
        return {
          id: String(cve.id || ''),
          published: String(cve.published || ''),
          lastModified: String(cve.lastModified || ''),
          description: String((enDesc as Record<string, unknown>)?.value || ''),
          severity: String(cvssData.baseSeverity || 'UNSCORED'),
          baseScore: typeof cvssData.baseScore === 'number' ? cvssData.baseScore : null,
          source: 'NIST National Vulnerability Database (NVD 2.0)',
          sourceUrl: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(String(cve.id || ''))}`,
        };
      });
    } else {
      nvdStatus = `NVD API returned HTTP ${nvdRes.status}`;
    }
  } catch {
    nvdStatus = 'NIST NVD API temporarily unreachable';
  }

  threatCache = {
    fetchedAt: now,
    kevItems,
    cveItems,
    sourcesStatus: { cisaKev: cisaStatus, nvdCve: nvdStatus },
  };

  return res.json({
    cached: false,
    lastUpdated: new Date(now).toISOString(),
    ...threatCache,
  });
});

// 9. MKG Admin Panel, Real-Time Sync (SSE) & Dynamic Site Content + Loksewa PDF Library
const liveClients = new Set<express.Response>();

function broadcastLiveEvent(topic: 'content' | 'notes', payload: Record<string, unknown> = {}) {
  const data = JSON.stringify({ topic, at: Date.now(), ...payload });
  const frame = `event: ${topic}\ndata: ${data}\n\n`;
  for (const client of liveClients) {
    try {
      client.write(frame);
    } catch {
      liveClients.delete(client);
    }
  }
}

app.get('/api/live-events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, at: Date.now() })}\n\n`);
  liveClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(heartbeat);
      liveClients.delete(res);
    }
  }, 20_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    liveClients.delete(res);
  });
});

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const check = verifyAdminToken(req.headers.authorization);
  if (!check.valid) {
    return res.status(401).json({ error: 'Admin authorization required. Please unlock the Admin Panel.' });
  }
  return next();
}

app.post('/api/admin/unlock', rateLimit(30), (req, res) => {
  const { passcode } = (req.body || {}) as { passcode?: string };
  if (typeof passcode !== 'string' || !passcode.trim()) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid passcode.' });
  }
  if (!verifyAdminPasscode(passcode.trim())) {
    return res.status(401).json({ ok: false, error: 'Invalid passcode.' });
  }
  const session = issueAdminToken();
  return res.json({
    ok: true,
    token: session.token,
    expiresAt: session.expiresAt,
    usingEnvOverride: Boolean(process.env.ADMIN_PASSCODE?.trim()),
  });
});

app.get('/api/admin/session', (req, res) => {
  const check = verifyAdminToken(req.headers.authorization);
  return res.json({
    authenticated: check.valid,
    expiresAt: check.expiresAt || null,
    usingEnvOverride: Boolean(process.env.ADMIN_PASSCODE?.trim()),
  });
});

app.post('/api/admin/logout', requireAdmin, (_req, res) => {
  invalidateAllAdminSessions();
  return res.json({ ok: true });
});

app.put('/api/admin/passcode', rateLimit(10), requireAdmin, (req, res) => {
  const { currentPasscode, newPasscode } = (req.body || {}) as {
    currentPasscode?: string;
    newPasscode?: string;
  };
  if (typeof currentPasscode !== 'string' || !verifyAdminPasscode(currentPasscode.trim())) {
    return res.status(403).json({ error: 'Current passcode is incorrect.' });
  }
  if (typeof newPasscode !== 'string' || newPasscode.trim().length < 6 || newPasscode.trim().length > 128) {
    return res.status(400).json({ error: 'New passcode must be between 6 and 128 characters.' });
  }
  const result = updateAdminPasscode(newPasscode.trim());
  const session = issueAdminToken();
  return res.json({
    ok: true,
    token: session.token,
    expiresAt: session.expiresAt,
    overriddenByEnv: result.overriddenByEnv,
  });
});

app.get('/api/site-content', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json(readSiteContent());
});

app.put('/api/admin/site-content', requireAdmin, (req, res) => {
  try {
    const updated = writeSiteContent(req.body || {});
    broadcastLiveEvent('content', { updatedAt: updated.updatedAt });
    return res.json({ ok: true, content: updated });
  } catch (err: unknown) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save site content.' });
  }
});

app.post('/api/admin/site-content/reset', requireAdmin, (_req, res) => {
  const fresh = resetSiteContent();
  broadcastLiveEvent('content', { updatedAt: fresh.updatedAt });
  return res.json({ ok: true, content: fresh });
});

// Loksewa Google Drive PDF Notes Endpoints
app.get('/api/loksewa/notes', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const notes = readLoksewaNotesMeta().filter((n) => Boolean(n.driveFileId && n.driveUrl));
  const wantsAll = req.query.all === '1' && verifyAdminToken(req.headers.authorization).valid;
  const filtered = wantsAll ? notes : notes.filter((n) => n.published);
  filtered.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
  return res.json({ notes: filtered.map(toPublicLoksewaNote) });
});

app.post('/api/loksewa/notes/:id/open', rateLimit(60), (req, res) => {
  const id = String(req.params.id || '');
  const notes = readLoksewaNotesMeta();
  const note = notes.find((n) => n.id === id && n.published);
  if (!note) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  note.opens = (Number(note.opens) || 0) + 1;
  writeLoksewaNotesMeta(notes);
  broadcastLiveEvent('notes', { action: 'opened', id, opens: note.opens });
  return res.json({ ok: true, opens: note.opens });
});

app.post('/api/admin/loksewa/notes', requireAdmin, (req, res) => {
  try {
    const body = (req.body || {}) as {
      title?: string;
      subject?: string;
      level?: string;
      language?: string;
      description?: string;
      driveUrl?: string;
      featured?: boolean;
      published?: boolean;
    };

    const title = sanitizeString(body.title, 180);
    if (title.length < 2) {
      return res.status(400).json({ error: 'Please provide a descriptive note title.' });
    }

    const parsedDrive = parseGoogleDrivePdfUrl(body.driveUrl);
    if (!parsedDrive.valid) {
      return res.status(400).json({ error: parsedDrive.error });
    }

    const allowedLangs: Array<'Nepali' | 'English' | 'Bilingual'> = ['Nepali', 'English', 'Bilingual'];
    const lang = allowedLangs.includes(body.language as 'Nepali' | 'English' | 'Bilingual')
      ? (body.language as 'Nepali' | 'English' | 'Bilingual')
      : 'Bilingual';

    const newNote: LoksewaNoteMeta = {
      id: `lok_${crypto.randomUUID().slice(0, 12)}`,
      title,
      subject: sanitizeString(body.subject, 80, 'Computer Science & IT'),
      level: sanitizeString(body.level, 80, 'Computer Operator'),
      language: lang,
      description: sanitizeString(body.description, 600),
      driveFileId: parsedDrive.fileId,
      driveUrl: parsedDrive.driveUrl,
      previewUrl: parsedDrive.previewUrl,
      downloadUrl: parsedDrive.downloadUrl,
      opens: 0,
      featured: Boolean(body.featured),
      published: body.published !== false,
      addedAt: new Date().toISOString(),
    };

    const notes = readLoksewaNotesMeta().filter((n) => Boolean(n.driveFileId && n.driveUrl));
    notes.unshift(newNote);
    writeLoksewaNotesMeta(notes);
    broadcastLiveEvent('notes', { action: 'added', id: newNote.id });

    return res.status(201).json({ ok: true, note: toPublicLoksewaNote(newNote) });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to save Google Drive link.' });
  }
});

app.patch('/api/admin/loksewa/notes/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const notes = readLoksewaNotesMeta();
  const idx = notes.findIndex((n) => n.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  const body = (req.body || {}) as Partial<LoksewaNoteMeta>;
  const existing = notes[idx];

  let nextDriveFileId = existing.driveFileId;
  let nextDriveUrl = existing.driveUrl;
  let nextPreviewUrl = existing.previewUrl;
  let nextDownloadUrl = existing.downloadUrl;

  if (typeof body.driveUrl === 'string' && body.driveUrl.trim()) {
    const parsedDrive = parseGoogleDrivePdfUrl(body.driveUrl);
    if (!parsedDrive.valid) {
      return res.status(400).json({ error: parsedDrive.error });
    }
    nextDriveFileId = parsedDrive.fileId;
    nextDriveUrl = parsedDrive.driveUrl;
    nextPreviewUrl = parsedDrive.previewUrl;
    nextDownloadUrl = parsedDrive.downloadUrl;
  }

  const allowedLangs: Array<'Nepali' | 'English' | 'Bilingual'> = ['Nepali', 'English', 'Bilingual'];
  notes[idx] = {
    ...existing,
    title: body.title ? sanitizeString(body.title, 180, existing.title) : existing.title,
    subject: body.subject ? sanitizeString(body.subject, 80, existing.subject) : existing.subject,
    level: body.level ? sanitizeString(body.level, 80, existing.level) : existing.level,
    language:
      body.language && allowedLangs.includes(body.language) ? body.language : existing.language,
    description:
      typeof body.description === 'string'
        ? sanitizeString(body.description, 600)
        : existing.description,
    driveFileId: nextDriveFileId,
    driveUrl: nextDriveUrl,
    previewUrl: nextPreviewUrl,
    downloadUrl: nextDownloadUrl,
    featured: typeof body.featured === 'boolean' ? body.featured : existing.featured,
    published: typeof body.published === 'boolean' ? body.published : existing.published,
  };
  writeLoksewaNotesMeta(notes);
  broadcastLiveEvent('notes', { action: 'updated', id });
  return res.json({ ok: true, note: toPublicLoksewaNote(notes[idx]) });
});

app.delete('/api/admin/loksewa/notes/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const notes = readLoksewaNotesMeta();
  const target = notes.find((n) => n.id === id);
  if (!target) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  const remaining = notes.filter((n) => n.id !== id);
  writeLoksewaNotesMeta(remaining);
  broadcastLiveEvent('notes', { action: 'deleted', id });
  return res.json({ ok: true });
});

// Mount Vite dev middleware or serve static dist build
async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`MKG Cyber Security platform running on http://0.0.0.0:${port}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
