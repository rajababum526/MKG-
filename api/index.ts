import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import net from 'node:net';
import path from 'node:path';
import tls from 'node:tls';

// Self-contained Vercel Node.js serverless API handler.
// Avoids relative .ts imports, vite, and firebase-admin so Vercel ESM bundling cannot fail.

const DATA_DIR = path.resolve('/tmp', 'mkg-data');
const SITE_CONTENT_FILE = path.resolve(DATA_DIR, 'site-content.json');
const LOKSEWA_INDEX_FILE = path.resolve(DATA_DIR, 'loksewa-notes.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

const SESSION_TTL_MS = 4 * 60 * 60 * 1000;
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() ||
  (process.env.ADMIN_PASSCODE?.trim()
    ? crypto.createHmac('sha256', 'mkg-session-key-v1').update(process.env.ADMIN_PASSCODE.trim()).digest('hex')
    : process.env.VERCEL_DEPLOYMENT_ID
      ? crypto.createHmac('sha256', 'mkg-vercel-v1').update(process.env.VERCEL_DEPLOYMENT_ID).digest('hex')
      : crypto.randomBytes(32).toString('hex'));

// Salted scrypt digest used when ADMIN_PASSCODE env var and custom auth file are unset.
const DEFAULT_SALT = '674d3391550e531cefa0fcc412435d07';
const DEFAULT_HASH =
  'c104ecd5a4b2a40635ca9da3ea1db2f3151e315a4485c034fd691bf121d1d80cec73db7748195a611cc5f248b05aed384fc2cc0d42a87e5978b1d5bae47378d9';

let sessionEpoch = 1;

interface LoksewaNoteMeta {
  id: string;
  title: string;
  subject: string;
  level: string;
  language: 'Nepali' | 'English' | 'Bilingual';
  description: string;
  driveFileId: string;
  driveUrl: string;
  previewUrl: string;
  downloadUrl: string;
  opens: number;
  featured: boolean;
  published: boolean;
  addedAt: string;
}

const INITIAL_LOKSEWA_NOTES: LoksewaNoteMeta[] = [
  {
    id: 'lok_03b0bffa-6a7',
    title: 'C programming',
    subject: 'Computer Science & IT',
    level: 'Computer Operator',
    language: 'English',
    description: '',
    driveFileId: '1PkdtRqRKplclVBBgNjpHpRZiY_2TUyvj',
    driveUrl: 'https://drive.google.com/file/d/1PkdtRqRKplclVBBgNjpHpRZiY_2TUyvj/view',
    previewUrl: 'https://drive.google.com/file/d/1PkdtRqRKplclVBBgNjpHpRZiY_2TUyvj/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1PkdtRqRKplclVBBgNjpHpRZiY_2TUyvj',
    opens: 0,
    featured: false,
    published: true,
    addedAt: '2026-12-28T08:36:45.190Z',
  },
];

const DEFAULT_SITE_CONTENT = {
  announcement: {
    enabled: false,
    text: 'New Loksewa IT & Cyber Security PDF notes are now available for download.',
    linkLabel: 'Open Loksewa Notes',
    linkPath: '/loksewa-notes',
  },
  hero: {
    kicker: 'Megha Kumari Gupta Cyber Security · Intelligence. Protection. Digital Trust.',
    heading: 'SECURE YOUR DIGITAL WORLD.',
    subtitle: 'Advanced Cybersecurity. Intelligent Protection. A Safer Digital Future.',
    rotatingPhrases: [
      'Web & TLS Header Hardening',
      'Live CISA KEV & NIST NVD Feeds',
      'Loksewa IT & Cyber PDF Notes',
      'Server-Secured MKG Cyber AI',
    ],
    description:
      'Founded by Megha Kumari Gupta, MKG Cyber Security delivers live HTTP header and TLS inspections, DNS/SPF/DMARC verification, CISA KEV and NIST NVD threat intelligence, cryptographic privacy tools, Loksewa study notes, and server-secured AI security guidance.',
    primaryCta: 'Explore Security Tools',
    secondaryCta: 'Ask MKG Cyber AI',
    tertiaryCta: 'Loksewa PDF Notes',
    founderBadge: 'Founder & Principal Security Architect',
    founderBioShort:
      'Committed to building accessible, evidence-based cybersecurity resilience—helping enterprises, developers, Loksewa aspirants, and citizens across Nepal and globally defend against digital threats.',
    establishedLabel: 'MKG Cyber Security · Est. 2026',
  },
  stats: [
    { value: '20+', label: 'Defensive Diagnostic Tools', sublabel: 'Browser & Server Verified' },
    { value: 'CISA + NVD', label: 'Live Threat Intelligence', sublabel: 'Public Advisory Feeds' },
    { value: 'PDF', label: 'Security & Loksewa Reports', sublabel: 'Instant Exports & Notes' },
    { value: '24/7', label: 'MKG Cyber AI Guidance', sublabel: 'Server-Secured Assistant' },
  ],
  about: {
    kicker: '02. About Megha Kumari Gupta Cyber Security',
    heading: 'Intelligence. Protection. Digital Trust.',
    paragraph1:
      'Megha Kumari Gupta Cyber Security (MKG Cyber Security) was established by Megha Kumari Gupta with a clear mandate: make reliable cybersecurity intelligence, web posture diagnostics, and defensive protection accessible to every builder, business, student, and citizen.',
    paragraph2:
      'Rather than relying on opaque scores or exaggerated claims, our platform centers on verifiable HTTP header inspections, TLS certificate checks, DNS/SPF/DMARC email authentication verification, cryptographic hashing, phishing awareness analysis, curated Loksewa PDF notes, and authoritative vulnerability advisories.',
  },
  newsletter: {
    kicker: '10. Security Advisories Newsletter',
    heading: 'Receive Defensive Briefings from MKG Cyber Security',
    subtitle:
      'Monthly vulnerability roundups, phishing awareness updates, and defensive architecture briefs.',
    placeholder: 'you@organization.com',
    buttonLabel: 'Subscribe',
  },
  footer: {
    tagline: 'Intelligence. Protection. Digital Trust.',
    companyName: 'MEGHA KUMARI GUPTA CYBER SECURITY',
    copyright: '© 2026 Megha Kumari Gupta Cyber Security. All Rights Reserved.',
  },
  faqs: [
    {
      q: 'What is Megha Kumari Gupta Cyber Security (MKG Cyber Security)?',
      a: 'Megha Kumari Gupta Cyber Security is a defensive cybersecurity technology, threat intelligence, and digital awareness platform founded by Megha Kumari Gupta. Our mission is Intelligence. Protection. Digital Trust.',
    },
    {
      q: 'Are the MKG Security Tools safe and legal to use?',
      a: 'Yes. Every tool on MKG Cyber Security is strictly defensive and non-intrusive—checking password entropy locally in your browser, inspecting public HTTP security headers, resolving public DNS/RDAP records, and assessing defensive readiness on authorized assets.',
    },
    {
      q: 'Where can I open Loksewa IT & Cyber Security PDF notes?',
      a: 'Visit the Loksewa Notes section from the top menu to browse, filter by subject or exam level, preview online, and open or download PDF study notes directly via public Google Drive links—no sign-up required.',
    },
  ],
  cv: {
    fullName: 'Megha Kumari Gupta',
    shortLocation: 'Birgunj, Parsa-10, Nepal',
    phone: '+9779818390433',
    email: 'megha9818390433@gmail.com',
    pdfUrl: '/assets/aistudio/Megha_CV_fe0f55a4.pdf',
    careerObjective: '',
    education: [],
    certifications: [],
    workExperience: [],
    technicalSkills: [],
    skillsAndAbilities: [],
    scholarships: [],
    extracurricularActivities: [],
    personalDetails: {
      dateOfBirth: 'September 29, 2000',
      languagesKnown: 'English, Nepali, Hindi, Bhojpuri, Maithili',
      contactAddress: 'Ghadiarwa, Birgunj-10, Parsa, Madhesh, Nepal',
      fathersName: 'Birendra Kumar Gupta',
      mothersName: 'Anita Devi',
    },
    declaration: '',
  },
  customArticles: [],
  updatedAt: new Date().toISOString(),
};

type ReqLike = IncomingMessage & { body?: unknown; query?: Record<string, string | string[] | undefined> };

function ensureDirs(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Non-fatal on restricted environments
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ReqLike): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total <= 1024 * 1024) chunks.push(buf);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')) as Record<string, unknown>);
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sanitizeString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

function timingSafeHexEqual(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length !== bufB.length || bufA.length === 0) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function verifyAdminPasscode(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length < 4 || candidate.length > 128) {
    return false;
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  ensureDirs();
  if (fs.existsSync(ADMIN_AUTH_FILE)) {
    try {
      const saved = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8')) as {
        salt?: string;
        hash?: string;
      };
      if (saved.salt && saved.hash) {
        const derived = crypto.scryptSync(candidate, saved.salt, 64).toString('hex');
        return timingSafeHexEqual(derived, saved.hash);
      }
    } catch {
      // Fallback below
    }
  }
  const derivedDefault = crypto.scryptSync(candidate, DEFAULT_SALT, 64).toString('hex');
  return timingSafeHexEqual(derivedDefault, DEFAULT_HASH);
}

function issueAdminToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: expiresAt, epoch: sessionEpoch, jti: crypto.randomUUID() }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyAdminToken(authHeader: string | undefined): { valid: boolean; expiresAt?: number } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return { valid: false };
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  if (!payload || !sig) return { valid: false };
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
      epoch?: number;
    };
    if (parsed.role !== 'admin') return { valid: false };
    if (parsed.epoch !== sessionEpoch) return { valid: false };
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return { valid: false };
    return { valid: true, expiresAt: parsed.exp };
  } catch {
    return { valid: false };
  }
}

const DRIVE_FILE_ID_RE = /^[a-zA-Z0-9_-]{10,120}$/;

function parseGoogleDrivePdfUrl(rawUrl: unknown) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false as const, error: 'Please paste a Google Drive PDF URL.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false as const, error: 'Please enter a valid https:// Google Drive URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false as const, error: 'Google Drive URL must start with https://' };
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== 'drive.google.com' && host !== 'docs.google.com') {
    return {
      valid: false as const,
      error: 'Only Google Drive links (drive.google.com or docs.google.com) are supported.',
    };
  }
  let fileId = '';
  const m = parsed.pathname.match(/\/(?:file|document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/);
  if (m && m[1]) fileId = m[1];
  if (!fileId) {
    const q = parsed.searchParams.get('id');
    if (q) fileId = q.trim();
  }
  if (!fileId || !DRIVE_FILE_ID_RE.test(fileId)) {
    return { valid: false as const, error: 'Could not find a valid Google Drive file ID.' };
  }
  return {
    valid: true as const,
    fileId,
    driveUrl: `https://drive.google.com/file/d/${fileId}/view`,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
  };
}

function readSiteContent(): Record<string, unknown> {
  ensureDirs();
  if (fs.existsSync(SITE_CONTENT_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(SITE_CONTENT_FILE, 'utf-8')) as Record<string, unknown>;
    } catch {
      // Fallback
    }
  }
  return structuredClone(DEFAULT_SITE_CONTENT);
}

function readLoksewaNotes(): LoksewaNoteMeta[] {
  ensureDirs();
  if (fs.existsSync(LOKSEWA_INDEX_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(LOKSEWA_INDEX_FILE, 'utf-8'));
      if (Array.isArray(raw)) return raw as LoksewaNoteMeta[];
    } catch {
      // Fallback
    }
  }
  return structuredClone(INITIAL_LOKSEWA_NOTES);
}

function writeJsonSafe(filePath: string, data: unknown): void {
  ensureDirs();
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only edge contexts
  }
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (!net.isIP(ip)) return true;
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
    return true;
  }
  const clean = lower.startsWith('::ffff:') ? lower.slice(7) : lower;
  const parts = clean.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === 'localhost' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === 'metadata.google.internal' ||
    h === '169.254.169.254'
  );
}

function normalizeHostname(raw: string): string {
  const trimmed = raw.trim().replace(/^https?:\/\//i, '').split('/')[0].split(':')[0].toLowerCase();
  if (!trimmed || trimmed.length > 253 || isBlockedHostname(trimmed)) {
    throw new Error('Please provide a valid public domain name.');
  }
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(trimmed) && !net.isIP(trimmed)) {
    throw new Error('Please provide a valid domain name.');
  }
  return trimmed;
}

async function validatePublicUrl(rawUrl: string): Promise<{ url: URL; resolvedIp: string }> {
  const trimmed = rawUrl.trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const url = new URL(withProto);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only HTTP/HTTPS URLs are supported.');
  }
  if (isBlockedHostname(url.hostname)) {
    throw new Error('Internal or local hostnames are blocked.');
  }
  const resolved = await dns.lookup(url.hostname, { all: true });
  if (!resolved.length || resolved.some((r) => isPrivateOrReservedIp(r.address))) {
    throw new Error('Target does not resolve to a public IP address.');
  }
  return { url, resolvedIp: resolved[0].address };
}

async function inspectTlsCertificate(hostname: string): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    const socket = tls.connect({ host: hostname, port: 443, servername: hostname, rejectUnauthorized: false });
    const timer = setTimeout(() => {
      socket.destroy();
      resolve(null);
    }, 5000);
    socket.on('secureConnect', () => {
      clearTimeout(timer);
      const cert = socket.getPeerCertificate();
      const protocol = socket.getProtocol();
      const validTo = cert?.valid_to ? new Date(cert.valid_to) : null;
      const daysRemaining = validTo ? Math.ceil((validTo.getTime() - Date.now()) / 86400000) : null;
      socket.end();
      resolve({
        authorized: socket.authorized,
        protocol: protocol || 'Unknown',
        issuer: cert?.issuer?.O || cert?.issuer?.CN || 'Unknown',
        validFrom: cert?.valid_from || null,
        validTo: cert?.valid_to || null,
        daysRemaining,
      });
    });
    socket.on('error', () => {
      clearTimeout(timer);
      resolve(null);
    });
  });
}

let threatCache: {
  fetchedAt: number;
  kevItems: Array<Record<string, unknown>>;
  cveItems: Array<Record<string, unknown>>;
  sourcesStatus: { cisaKev: string; nvdCve: string };
} | null = null;

export default async function handler(req: ReqLike, res: ServerResponse): Promise<void> {
  try {
    const method = (req.method || 'GET').toUpperCase();
    const rawUrl = req.url || '/api/health';
    const parsedUrl = new URL(rawUrl, 'https://meghagupta.vercel.app');
    const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined;

    if (method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    // Health check
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, runtime: 'vercel', timestamp: new Date().toISOString() });
    }

    // SSE endpoint acknowledgment (Vercel serverless handles real-time via Firestore onSnapshot)
    if (pathname === '/api/live-events' && method === 'GET') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.end(`event: connected\ndata: ${JSON.stringify({ ok: true, mode: 'vercel-cloud-sync' })}\n\n`);
      return;
    }

    // Admin unlock
    if (pathname === '/api/admin/unlock' && method === 'POST') {
      const body = await readJsonBody(req);
      const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
      if (!passcode) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a valid passcode.' });
      }
      if (!verifyAdminPasscode(passcode)) {
        return sendJson(res, 401, { ok: false, error: 'Invalid passcode.' });
      }
      const session = issueAdminToken();
      return sendJson(res, 200, {
        ok: true,
        token: session.token,
        expiresAt: session.expiresAt,
        usingEnvOverride: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      });
    }

    if (pathname === '/api/admin/session' && method === 'GET') {
      const check = verifyAdminToken(authHeader);
      return sendJson(res, 200, {
        authenticated: check.valid,
        expiresAt: check.expiresAt || null,
        usingEnvOverride: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      });
    }

    if (pathname === '/api/admin/logout' && method === 'POST') {
      if (!verifyAdminToken(authHeader).valid) {
        return sendJson(res, 401, { error: 'Admin authorization required.' });
      }
      sessionEpoch += 1;
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/admin/passcode' && method === 'PUT') {
      if (!verifyAdminToken(authHeader).valid) {
        return sendJson(res, 401, { error: 'Admin authorization required.' });
      }
      const body = await readJsonBody(req);
      const currentPasscode = typeof body.currentPasscode === 'string' ? body.currentPasscode.trim() : '';
      const newPasscode = typeof body.newPasscode === 'string' ? body.newPasscode.trim() : '';
      if (!verifyAdminPasscode(currentPasscode)) {
        return sendJson(res, 403, { error: 'Current passcode is incorrect.' });
      }
      if (newPasscode.length < 6 || newPasscode.length > 128) {
        return sendJson(res, 400, { error: 'New passcode must be between 6 and 128 characters.' });
      }
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = crypto.scryptSync(newPasscode, salt, 64).toString('hex');
      writeJsonSafe(ADMIN_AUTH_FILE, { salt, hash, updatedAt: new Date().toISOString() });
      sessionEpoch += 1;
      const session = issueAdminToken();
      return sendJson(res, 200, {
        ok: true,
        token: session.token,
        expiresAt: session.expiresAt,
        overriddenByEnv: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      });
    }

    // Site content
    if (pathname === '/api/site-content' && method === 'GET') {
      ensureDirs();
      if (!fs.existsSync(SITE_CONTENT_FILE)) {
        return sendJson(res, 200, { initialized: false });
      }
      return sendJson(res, 200, readSiteContent());
    }

    if (pathname === '/api/admin/site-content' && method === 'PUT') {
      if (!verifyAdminToken(authHeader).valid) {
        return sendJson(res, 401, { error: 'Admin authorization required.' });
      }
      const patch = await readJsonBody(req);
      const current = readSiteContent();
      const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
      writeJsonSafe(SITE_CONTENT_FILE, next);
      return sendJson(res, 200, { ok: true, content: next });
    }

    if (pathname === '/api/admin/site-content/reset' && method === 'POST') {
      if (!verifyAdminToken(authHeader).valid) {
        return sendJson(res, 401, { error: 'Admin authorization required.' });
      }
      const fresh = { ...structuredClone(DEFAULT_SITE_CONTENT), updatedAt: new Date().toISOString() };
      writeJsonSafe(SITE_CONTENT_FILE, fresh);
      return sendJson(res, 200, { ok: true, content: fresh });
    }

    // Loksewa Notes
    if (pathname === '/api/loksewa/notes' && method === 'GET') {
      const notes = readLoksewaNotes().filter((n) => Boolean(n.driveFileId && n.driveUrl));
      const wantsAll =
        parsedUrl.searchParams.get('all') === '1' && verifyAdminToken(authHeader).valid;
      const filtered = wantsAll ? notes : notes.filter((n) => n.published);
      filtered.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
      return sendJson(res, 200, { notes: filtered });
    }

    const openMatch = pathname.match(/^\/api\/loksewa\/notes\/([^/]+)\/open$/);
    if (openMatch && method === 'POST') {
      const id = decodeURIComponent(openMatch[1]);
      const notes = readLoksewaNotes();
      const note = notes.find((n) => n.id === id && n.published);
      if (!note) return sendJson(res, 404, { error: 'Note not found.' });
      note.opens = (Number(note.opens) || 0) + 1;
      writeJsonSafe(LOKSEWA_INDEX_FILE, notes);
      return sendJson(res, 200, { ok: true, opens: note.opens });
    }

    if (pathname === '/api/admin/loksewa/notes' && method === 'POST') {
      if (!verifyAdminToken(authHeader).valid) {
        return sendJson(res, 401, { error: 'Admin authorization required.' });
      }
      const body = await readJsonBody(req);
      const title = sanitizeString(body.title, 180);
      if (title.length < 2) return sendJson(res, 400, { error: 'Please provide a descriptive note title.' });
      const parsedDrive = parseGoogleDrivePdfUrl(body.driveUrl);
      if (!parsedDrive.valid) return sendJson(res, 400, { error: parsedDrive.error });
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
      const notes = readLoksewaNotes();
      notes.unshift(newNote);
      writeJsonSafe(LOKSEWA_INDEX_FILE, notes);
      return sendJson(res, 201, { ok: true, note: newNote });
    }

    const noteIdMatch = pathname.match(/^\/api\/admin\/loksewa\/notes\/([^/]+)$/);
    if (noteIdMatch && method === 'PATCH') {
      if (!verifyAdminToken(authHeader).valid) {
        return sendJson(res, 401, { error: 'Admin authorization required.' });
      }
      const id = decodeURIComponent(noteIdMatch[1]);
      const notes = readLoksewaNotes();
      const idx = notes.findIndex((n) => n.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Note not found.' });
      const body = await readJsonBody(req);
      const existing = notes[idx];
      let nextDrive = {
        driveFileId: existing.driveFileId,
        driveUrl: existing.driveUrl,
        previewUrl: existing.previewUrl,
        downloadUrl: existing.downloadUrl,
      };
      if (typeof body.driveUrl === 'string' && body.driveUrl.trim()) {
        const parsedDrive = parseGoogleDrivePdfUrl(body.driveUrl);
        if (!parsedDrive.valid) return sendJson(res, 400, { error: parsedDrive.error });
        nextDrive = {
          driveFileId: parsedDrive.fileId,
          driveUrl: parsedDrive.driveUrl,
          previewUrl: parsedDrive.previewUrl,
          downloadUrl: parsedDrive.downloadUrl,
        };
      }
      notes[idx] = {
        ...existing,
        ...nextDrive,
        title: typeof body.title === 'string' ? sanitizeString(body.title, 180, existing.title) : existing.title,
        subject: typeof body.subject === 'string' ? sanitizeString(body.subject, 80, existing.subject) : existing.subject,
        level: typeof body.level === 'string' ? sanitizeString(body.level, 80, existing.level) : existing.level,
        language:
          body.language === 'Nepali' || body.language === 'English' || body.language === 'Bilingual'
            ? body.language
            : existing.language,
        description:
          typeof body.description === 'string' ? sanitizeString(body.description, 600) : existing.description,
        featured: typeof body.featured === 'boolean' ? body.featured : existing.featured,
        published: typeof body.published === 'boolean' ? body.published : existing.published,
      };
      writeJsonSafe(LOKSEWA_INDEX_FILE, notes);
      return sendJson(res, 200, { ok: true, note: notes[idx] });
    }

    if (noteIdMatch && method === 'DELETE') {
      if (!verifyAdminToken(authHeader).valid) {
        return sendJson(res, 401, { error: 'Admin authorization required.' });
      }
      const id = decodeURIComponent(noteIdMatch[1]);
      const notes = readLoksewaNotes();
      if (!notes.some((n) => n.id === id)) return sendJson(res, 404, { error: 'Note not found.' });
      writeJsonSafe(
        LOKSEWA_INDEX_FILE,
        notes.filter((n) => n.id !== id),
      );
      return sendJson(res, 200, { ok: true });
    }

    // MKG Cyber AI proxy (lazy import @google/genai)
    if (pathname === '/api/ai/chat' && method === 'POST') {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return sendJson(res, 503, {
          error: 'MKG Cyber AI requires GEMINI_API_KEY configured in Vercel Environment Variables.',
        });
      }
      const body = await readJsonBody(req);
      const message = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : '';
      if (!message) return sendJson(res, 400, { error: 'Please enter a cybersecurity question.' });
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: message,
        config: {
          systemInstruction:
            'You are MKG Cyber AI, the strictly defensive cybersecurity assistant for Megha Kumari Gupta Cyber Security (MKG Cyber Security). Provide accurate, ethical, defensive cybersecurity guidance, phishing awareness, secure configuration, and learning roadmaps. Refuse exploit/malware/unauthorized access requests.',
        },
      });
      return sendJson(res, 200, { reply: response.text || 'No response generated.' });
    }

    // Live Threats (CISA KEV + NIST NVD)
    if (pathname === '/api/threats/live' && method === 'GET') {
      const now = Date.now();
      if (threatCache && now - threatCache.fetchedAt < 15 * 60 * 1000) {
        return sendJson(res, 200, {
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
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8000);
        const r = await fetch(
          'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
          { signal: ctrl.signal },
        );
        clearTimeout(t);
        if (r.ok) {
          const json = (await r.json()) as { vulnerabilities?: Array<Record<string, unknown>> };
          kevItems = (Array.isArray(json.vulnerabilities) ? json.vulnerabilities : [])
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
          cisaStatus = `CISA feed returned HTTP ${r.status}`;
        }
      } catch {
        cisaStatus = 'CISA KEV feed temporarily unreachable';
      }
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8000);
        const r = await fetch('https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=12', {
          signal: ctrl.signal,
        });
        clearTimeout(t);
        if (r.ok) {
          const json = (await r.json()) as { vulnerabilities?: Array<{ cve?: Record<string, unknown> }> };
          cveItems = (Array.isArray(json.vulnerabilities) ? json.vulnerabilities : []).map((item) => {
            const cve = item.cve || {};
            const descriptions = Array.isArray(cve.descriptions) ? cve.descriptions : [];
            const enDesc = descriptions.find((d: Record<string, unknown>) => d.lang === 'en') || descriptions[0];
            const metrics = (cve.metrics as Record<string, unknown>) || {};
            const v31 = Array.isArray(metrics.cvssMetricV31) ? (metrics.cvssMetricV31[0] as Record<string, unknown>) : null;
            const cvssData = (v31?.cvssData as Record<string, unknown>) || {};
            return {
              id: String(cve.id || ''),
              published: String(cve.published || ''),
              description: String((enDesc as Record<string, unknown>)?.value || ''),
              severity: String(cvssData.baseSeverity || 'UNSCORED'),
              score: typeof cvssData.baseScore === 'number' ? cvssData.baseScore : null,
              source: 'NIST NVD API 2.0',
              sourceUrl: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(String(cve.id || ''))}`,
            };
          });
        } else {
          nvdStatus = `NVD feed returned HTTP ${r.status}`;
        }
      } catch {
        nvdStatus = 'NIST NVD feed temporarily unreachable';
      }
      threatCache = {
        fetchedAt: now,
        kevItems,
        cveItems,
        sourcesStatus: { cisaKev: cisaStatus, nvdCve: nvdStatus },
      };
      return sendJson(res, 200, {
        cached: false,
        lastUpdated: new Date(now).toISOString(),
        ...threatCache,
      });
    }

    // Tools: website-inspect
    if (pathname === '/api/tools/website-inspect' && method === 'POST') {
      const body = await readJsonBody(req);
      const rawUrlInput = typeof body.url === 'string' ? body.url : '';
      if (!rawUrlInput) return sendJson(res, 400, { error: 'Please provide a public website URL.' });
      try {
        const { url, resolvedIp } = await validatePublicUrl(rawUrlInput);
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8000);
        const response = await fetch(url.toString(), {
          method: 'GET',
          redirect: 'follow',
          signal: ctrl.signal,
          headers: { 'User-Agent': 'MKG-Cyber-Security-Header-Inspector/1.0 (+defensive-check)' },
        }).finally(() => clearTimeout(t));
        const headersList = [
          { name: 'Strict-Transport-Security', value: response.headers.get('strict-transport-security'), importance: 'High', purpose: 'Enforces HTTPS connections and prevents protocol downgrade attacks.' },
          { name: 'Content-Security-Policy', value: response.headers.get('content-security-policy'), importance: 'High', purpose: 'Restricts executable script, frame, and resource origins to mitigate XSS.' },
          { name: 'X-Frame-Options', value: response.headers.get('x-frame-options'), importance: 'Medium', purpose: 'Protects users against clickjacking in unauthorized iframes.' },
          { name: 'X-Content-Type-Options', value: response.headers.get('x-content-type-options'), importance: 'Medium', purpose: 'Prevents MIME-type sniffing by browsers (recommended: nosniff).' },
          { name: 'Referrer-Policy', value: response.headers.get('referrer-policy'), importance: 'Medium', purpose: 'Limits leakage of sensitive path or query details in Referer headers.' },
          { name: 'Permissions-Policy', value: response.headers.get('permissions-policy'), importance: 'Low', purpose: 'Restricts browser APIs such as camera, microphone, and geolocation.' },
        ];
        const presentCount = headersList.filter((h) => Boolean(h.value)).length;
        const tlsInfo = url.protocol === 'https:' ? await inspectTlsCertificate(url.hostname) : null;
        const techHints: string[] = [];
        if (response.headers.get('server')) techHints.push(`Server: ${response.headers.get('server')}`);
        if (response.headers.get('x-powered-by')) techHints.push(`X-Powered-By: ${response.headers.get('x-powered-by')}`);
        if (response.headers.get('cf-ray')) techHints.push('CDN/WAF: Cloudflare');
        if (response.headers.get('x-vercel-id')) techHints.push('Hosting: Vercel Edge Network');
        const ratio = presentCount / headersList.length;
        const riskLevel = url.protocol !== 'https:' ? 'High' : ratio >= 0.8 ? 'Low' : ratio >= 0.45 ? 'Moderate' : 'Elevated';
        return sendJson(res, 200, {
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
          disclaimer: 'Passive HTTP header and TLS inspection only.',
        });
      } catch (err) {
        return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Unable to inspect website.' });
      }
    }

    // Tools: dns-lookup
    if (pathname === '/api/tools/dns-lookup' && method === 'POST') {
      const body = await readJsonBody(req);
      const domain = typeof body.domain === 'string' ? body.domain : '';
      try {
        const cleanDomain = normalizeHostname(domain);
        const safe = async <T,>(fn: () => Promise<T>, fb: T): Promise<T> => {
          try {
            return await fn();
          } catch {
            return fb;
          }
        };
        const [a, aaaa, mx, txt, ns, cname, dmarc] = await Promise.all([
          safe(() => dns.resolve4(cleanDomain), [] as string[]),
          safe(() => dns.resolve6(cleanDomain), [] as string[]),
          safe(() => dns.resolveMx(cleanDomain), [] as Array<{ exchange: string; priority: number }>),
          safe(() => dns.resolveTxt(cleanDomain), [] as string[][]),
          safe(() => dns.resolveNs(cleanDomain), [] as string[]),
          safe(() => dns.resolveCname(cleanDomain), [] as string[]),
          safe(() => dns.resolveTxt(`_dmarc.${cleanDomain}`), [] as string[][]),
        ]);
        const flatTxt = txt.map((p) => p.join(''));
        const flatDmarc = dmarc.map((p) => p.join(''));
        const hasSpf = flatTxt.some((t) => t.toLowerCase().startsWith('v=spf1'));
        const hasDmarc = flatDmarc.some((t) => t.toLowerCase().startsWith('v=dmarc1'));
        return sendJson(res, 200, {
          domain: cleanDomain,
          records: { a, aaaa, mx, txt: flatTxt, ns, cname, dmarc: flatDmarc },
          emailAuthentication: {
            hasSpf,
            hasDmarc,
            recommendation:
              hasSpf && hasDmarc
                ? 'SPF and DMARC TXT records are published. Verify DKIM signing and enforcement policy.'
                : 'Publish both SPF (v=spf1) and DMARC (_dmarc TXT v=DMARC1) records to mitigate spoofing.',
          },
        });
      } catch (err) {
        return sendJson(res, 400, { error: err instanceof Error ? err.message : 'DNS lookup failed.' });
      }
    }

    // Tools: domain-whois
    if (pathname === '/api/tools/domain-whois' && method === 'POST') {
      const body = await readJsonBody(req);
      const domain = typeof body.domain === 'string' ? body.domain : '';
      try {
        const cleanDomain = normalizeHostname(domain);
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8000);
        const r = await fetch(`https://rdap.org/domain/${encodeURIComponent(cleanDomain)}`, {
          signal: ctrl.signal,
          headers: { Accept: 'application/rdap+json, application/json' },
        }).finally(() => clearTimeout(t));
        if (!r.ok) return sendJson(res, r.status, { error: `RDAP registry returned HTTP ${r.status}.` });
        const data = (await r.json()) as Record<string, unknown>;
        return sendJson(res, 200, {
          domain: cleanDomain,
          ldhName: data.ldhName || cleanDomain,
          handle: data.handle || null,
          status: Array.isArray(data.status) ? data.status.map(String) : [],
          nameservers: Array.isArray(data.nameservers)
            ? data.nameservers.map((ns: Record<string, unknown>) => String(ns.ldhName || '')).filter(Boolean)
            : [],
          events: Array.isArray(data.events)
            ? data.events.map((ev: Record<string, unknown>) => ({
                action: String(ev.eventAction || ''),
                date: String(ev.eventDate || ''),
              }))
            : [],
          source: 'Public RDAP Registry (rdap.org)',
        });
      } catch (err) {
        return sendJson(res, 400, { error: err instanceof Error ? err.message : 'Domain RDAP lookup failed.' });
      }
    }

    // Tools: ip-info
    if (pathname === '/api/tools/ip-info' && method === 'POST') {
      const body = await readJsonBody(req);
      const fwd = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',')[0].trim() : '';
      const targetIp = (typeof body.ip === 'string' && body.ip.trim()) || fwd;
      if (!targetIp || !net.isIP(targetIp)) {
        return sendJson(res, 400, { error: 'Please provide a valid IPv4 or IPv6 address.' });
      }
      if (isPrivateOrReservedIp(targetIp)) {
        return sendJson(res, 200, {
          ip: targetIp,
          isPrivate: true,
          networkName: 'Private / Loopback / Local Network',
          country: 'Local Scope',
          cidr: 'RFC 1918 / Loopback',
          status: 'Non-routable internal IP address',
          source: 'Local Network Classification',
        });
      }
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 7000);
      const r = await fetch(`https://rdap.org/ip/${encodeURIComponent(targetIp)}`, {
        signal: ctrl.signal,
        headers: { Accept: 'application/rdap+json, application/json' },
      }).finally(() => clearTimeout(t));
      if (!r.ok) return sendJson(res, r.status, { error: `RDAP IP registry returned HTTP ${r.status}.` });
      const data = (await r.json()) as Record<string, unknown>;
      return sendJson(res, 200, {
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
    }

    // Tools: url-analyze
    if (pathname === '/api/tools/url-analyze' && method === 'POST') {
      const body = await readJsonBody(req);
      const trimmed = typeof body.url === 'string' ? body.url.trim() : '';
      if (trimmed.length < 4) return sendJson(res, 400, { error: 'Please enter a URL to analyze.' });
      let parsed: URL;
      try {
        parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
      } catch {
        return sendJson(res, 400, { error: 'Malformed URL syntax.' });
      }
      const findings: Array<{ indicator: string; severity: 'Low' | 'Moderate' | 'High'; detail: string }> = [];
      if (parsed.protocol !== 'https:') {
        findings.push({ indicator: 'Unencrypted Transport', severity: 'High', detail: 'URL uses HTTP instead of HTTPS.' });
      }
      if (parsed.username || parsed.password) {
        findings.push({ indicator: 'Embedded Credentials / @ Trick', severity: 'High', detail: 'URL includes userinfo before "@".' });
      }
      if (parsed.hostname.includes('xn--')) {
        findings.push({ indicator: 'Punycode / IDN Homograph Risk', severity: 'Moderate', detail: 'Verify lookalike character spoofing.' });
      }
      if (net.isIP(parsed.hostname)) {
        findings.push({ indicator: 'Direct IP Address Host', severity: 'Moderate', detail: 'Uses a raw IP address instead of a domain.' });
      }
      if (parsed.hostname.split('.').length - 2 >= 3) {
        findings.push({ indicator: 'Excessive Subdomain Nesting', severity: 'Moderate', detail: 'Deep subdomain nesting detected.' });
      }
      if (['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly'].includes(parsed.hostname.toLowerCase())) {
        findings.push({ indicator: 'URL Shortener Domain', severity: 'Moderate', detail: 'Shortened link masks final destination.' });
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
        findings.push({ indicator: 'Unverified / Non-Resolving Host', severity: 'Moderate', detail: 'Hostname did not resolve to a public IP.' });
      }
      const highCount = findings.filter((f) => f.severity === 'High').length;
      const modCount = findings.filter((f) => f.severity === 'Moderate').length;
      const riskLevel = highCount > 0 ? 'High' : modCount > 1 ? 'Elevated' : modCount === 1 ? 'Moderate' : 'Informational';
      return sendJson(res, 200, {
        analyzedUrl: parsed.toString(),
        hostname: parsed.hostname,
        protocol: parsed.protocol,
        dnsResolved,
        riskLevel,
        findings,
        disclaimer: 'Heuristic and DNS verification only.',
      });
    }

    return sendJson(res, 404, { error: `API route not found: ${method} ${pathname}` });
  } catch (err) {
    return sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Internal server error.',
    });
  }
}
