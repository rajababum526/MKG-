import React, { useState } from 'react';
import {
  Lock,
  Globe,
  Network,
  ShieldAlert,
  ClipboardCheck,
  Download,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { generateSecurityReportPdf } from '../lib/pdfReport';
import { makeSafeId, sanitizeText } from '../lib/validation';

type ToolSuite = 'password' | 'website' | 'network' | 'privacy' | 'assessment';

export const ToolsPage: React.FC = () => {
  const [suite, setSuite] = useState<ToolSuite>('password');

  // Password Security State
  const [pwInput, setPwInput] = useState('');
  const [genLength, setGenLength] = useState(18);
  const [genUpper, setGenUpper] = useState(true);
  const [genNumbers, setGenNumbers] = useState(true);
  const [genSymbols, setGenSymbols] = useState(true);
  const [generatedPw, setGeneratedPw] = useState('');
  const [copiedPw, setCopiedPw] = useState(false);

  // Website Security State
  const [siteUrl, setSiteUrl] = useState('');
  const [siteLoading, setSiteLoading] = useState(false);
  const [siteError, setSiteError] = useState('');
  const [siteResult, setSiteResult] = useState<{
    target: string;
    finalUrl: string;
    statusCode: number;
    resolvedIp: string;
    isHttps: boolean;
    headers: Array<{ name: string; value: string | null; importance: string; purpose: string }>;
    presentCount: number;
    totalChecked: number;
    tls: Record<string, unknown> | null;
    techHints: string[];
    riskLevel: string;
    disclaimer: string;
  } | null>(null);

  // Network State
  const [dnsDomain, setDnsDomain] = useState('');
  const [dnsLoading, setDnsLoading] = useState(false);
  const [dnsError, setDnsError] = useState('');
  const [dnsResult, setDnsResult] = useState<{
    domain: string;
    records: {
      a: string[];
      aaaa: string[];
      mx: Array<{ exchange: string; priority: number }>;
      txt: string[];
      ns: string[];
      cname: string[];
      dmarc: string[];
    };
    emailAuthentication: { hasSpf: boolean; hasDmarc: boolean; recommendation: string };
  } | null>(null);

  const [whoisDomain, setWhoisDomain] = useState('');
  const [whoisLoading, setWhoisLoading] = useState(false);
  const [whoisError, setWhoisError] = useState('');
  const [whoisResult, setWhoisResult] = useState<{
    domain: string;
    handle: string | null;
    status: string[];
    nameservers: string[];
    events: Array<{ action: string; date: string }>;
    source: string;
  } | null>(null);

  const [ipQuery, setIpQuery] = useState('');
  const [ipLoading, setIpLoading] = useState(false);
  const [ipError, setIpError] = useState('');
  const [ipResult, setIpResult] = useState<{
    ip: string;
    isPrivate: boolean;
    networkName: string;
    country: string;
    status: string;
    source: string;
    startAddress?: string | null;
    endAddress?: string | null;
  } | null>(null);

  // Privacy & Protection State
  const [urlCheckInput, setUrlCheckInput] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [urlResult, setUrlResult] = useState<{
    analyzedUrl: string;
    hostname: string;
    protocol: string;
    dnsResolved: boolean;
    riskLevel: string;
    findings: Array<{ indicator: string; severity: string; detail: string }>;
    disclaimer: string;
  } | null>(null);

  const [phishingText, setPhishingText] = useState('');
  const [phishingSender, setPhishingSender] = useState('');
  const [hashInput, setHashInput] = useState('');
  const [hashVerifyInput, setHashVerifyInput] = useState('');
  const [sha256Output, setSha256Output] = useState('');

  // Security Assessment State
  const [assessmentType, setAssessmentType] = useState<'personal' | 'business'>('personal');
  const [assessmentChecks, setAssessmentChecks] = useState<Record<string, boolean>>({
    mfa: true,
    uniquePasswords: true,
    updates: false,
    backups: false,
    dnsEmailAuth: false,
    encryption: true,
  });
  const [assessmentSaved, setAssessmentSaved] = useState('');

  const logToolHistory = (
    toolName: string,
    target: string,
    riskLevel: 'Informational' | 'Low' | 'Moderate' | 'Elevated' | 'High',
    summary: string,
  ) => {
    try {
      const raw = localStorage.getItem('mkg_tool_history');
      const existing = raw ? JSON.parse(raw) : [];
      const nextEntry = {
        id: makeSafeId('tool'),
        toolName: sanitizeText(toolName, 80),
        target: sanitizeText(target, 240),
        riskLevel,
        summary: sanitizeText(summary, 500),
        createdAt: new Date().toISOString(),
      };
      const updated = [nextEntry, ...(Array.isArray(existing) ? existing : [])].slice(0, 25);
      localStorage.setItem('mkg_tool_history', JSON.stringify(updated));
    } catch {
      // Non-blocking history log
    }
  };

  // Password calculations
  const computePasswordMetrics = (pw: string) => {
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/[0-9]/.test(pw)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(pw)) pool += 32;
    const entropy = pw.length > 0 && pool > 0 ? Math.round(pw.length * Math.log2(pool) * 10) / 10 : 0;
    const commonPatterns = /(1234|password|qwerty|admin|letmein|abc123)/i.test(pw);

    let level = 'Enter Password';
    if (pw.length > 0) {
      if (commonPatterns || entropy < 40 || pw.length < 8) level = 'High Risk (Weak)';
      else if (entropy < 60) level = 'Moderate';
      else if (entropy < 80) level = 'Strong';
      else level = 'Very Strong';
    }
    return { pool, entropy, commonPatterns, level };
  };

  const pwMetrics = computePasswordMetrics(pwInput);

  const generateSecurePassword = () => {
    let charset = 'abcdefghijkmnopqrstuvwxyz';
    if (genUpper) charset += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (genNumbers) charset += '23456789';
    if (genSymbols) charset += '!@#$%^&*()-_=+[]{}';

    const array = new Uint32Array(genLength);
    window.crypto.getRandomValues(array);
    let result = '';
    for (let i = 0; i < genLength; i++) {
      result += charset[array[i] % charset.length];
    }
    setGeneratedPw(result);
    setPwInput(result);
    setCopiedPw(false);
  };

  const handleCopyPw = async () => {
    if (!generatedPw) return;
    await navigator.clipboard.writeText(generatedPw);
    setCopiedPw(true);
    setTimeout(() => setCopiedPw(false), 1800);
  };

  // Website inspection
  const handleWebsiteInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    setSiteError('');
    setSiteResult(null);
    setSiteLoading(true);
    try {
      const res = await fetch('/api/tools/website-inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: siteUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Inspection failed');
      setSiteResult(data);
      await logToolHistory(
        'Website Security Header Checker',
        data.target,
        data.riskLevel,
        `${data.presentCount}/${data.totalChecked} security headers present (HTTP ${data.statusCode})`,
      );
    } catch (err) {
      setSiteError(err instanceof Error ? err.message : 'Unable to inspect website.');
    } finally {
      setSiteLoading(false);
    }
  };

  // DNS Lookup
  const handleDnsLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setDnsError('');
    setDnsResult(null);
    setDnsLoading(true);
    try {
      const res = await fetch('/api/tools/dns-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: dnsDomain }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'DNS lookup failed');
      setDnsResult(data);
      await logToolHistory(
        'DNS Lookup',
        data.domain,
        data.emailAuthentication.hasDmarc && data.emailAuthentication.hasSpf ? 'Low' : 'Moderate',
        `A: ${data.records.a.length}, MX: ${data.records.mx.length}, SPF: ${data.emailAuthentication.hasSpf}, DMARC: ${data.emailAuthentication.hasDmarc}`,
      );
    } catch (err) {
      setDnsError(err instanceof Error ? err.message : 'Unable to resolve DNS records.');
    } finally {
      setDnsLoading(false);
    }
  };

  // Domain RDAP / WHOIS
  const handleWhoisLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setWhoisError('');
    setWhoisResult(null);
    setWhoisLoading(true);
    try {
      const res = await fetch('/api/tools/domain-whois', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: whoisDomain }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'WHOIS lookup failed');
      setWhoisResult(data);
      await logToolHistory('Domain RDAP/WHOIS', data.domain, 'Informational', `Nameservers: ${data.nameservers.length}`);
    } catch (err) {
      setWhoisError(err instanceof Error ? err.message : 'Unable to query domain RDAP.');
    } finally {
      setWhoisLoading(false);
    }
  };

  // IP Info
  const handleIpLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIpError('');
    setIpResult(null);
    setIpLoading(true);
    try {
      const res = await fetch('/api/tools/ip-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip: ipQuery }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'IP lookup failed');
      setIpResult(data);
      await logToolHistory('IP Information Lookup', data.ip, 'Informational', `${data.networkName} (${data.country})`);
    } catch (err) {
      setIpError(err instanceof Error ? err.message : 'Unable to inspect IP.');
    } finally {
      setIpLoading(false);
    }
  };

  // URL Safety
  const handleUrlCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError('');
    setUrlResult(null);
    setUrlLoading(true);
    try {
      const res = await fetch('/api/tools/url-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlCheckInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'URL check failed');
      setUrlResult(data);
      await logToolHistory(
        'URL Safety Checker',
        data.analyzedUrl,
        data.riskLevel,
        `${data.findings.length} structural indicator(s) detected`,
      );
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Unable to analyze URL.');
    } finally {
      setUrlLoading(false);
    }
  };

  // SHA-256 Generator
  const computeSha256 = async (text: string) => {
    setHashInput(text);
    if (!text) {
      setSha256Output('');
      return;
    }
    const enc = new TextEncoder().encode(text);
    const buf = await window.crypto.subtle.digest('SHA-256', enc);
    const hex = Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    setSha256Output(hex);
  };

  // Phishing Analyzer (client heuristic)
  const phishingSignals: string[] = [];
  if (/(urgent|immediately|suspended|verify your account|wire transfer|click here within 24)/i.test(phishingText)) {
    phishingSignals.push('Urgency or account-suspension coercion language detected.');
  }
  if (/(password|otp|pin|bank account|social security|seed phrase)/i.test(phishingText)) {
    phishingSignals.push('Message solicits sensitive credentials, OTPs, or financial identifiers.');
  }
  if (/http:\/\//i.test(phishingText)) {
    phishingSignals.push('Contains unencrypted HTTP link(s).');
  }
  if (phishingSender && /@(gmail|yahoo|outlook|hotmail)\./i.test(phishingSender) && /(bank|support|security|admin|gov)/i.test(phishingText)) {
    phishingSignals.push('Institutional security message sent from a free webmail provider.');
  }

  // Browser privacy snapshot
  const browserSnapshot = {
    cookiesEnabled: typeof navigator !== 'undefined' ? navigator.cookieEnabled : false,
    doNotTrack: typeof navigator !== 'undefined' ? navigator.doNotTrack || 'Not set' : 'N/A',
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
    platform: typeof navigator !== 'undefined' ? navigator.platform : 'Unknown',
  };

  // Assessment scoring
  const assessmentQuestions =
    assessmentType === 'personal'
      ? [
          { key: 'mfa', label: 'Phishing-resistant MFA (passkey/authenticator app) enabled on email & banking' },
          { key: 'uniquePasswords', label: 'Unique 14+ character passwords stored in a password manager' },
          { key: 'updates', label: 'Automatic OS, browser, and mobile security updates enabled' },
          { key: 'backups', label: 'Encrypted offline or cloud backup tested within the past 90 days' },
          { key: 'encryption', label: 'Full-disk device encryption (FileVault / BitLocker) active' },
        ]
      : [
          { key: 'mfa', label: 'Organization-wide SSO & hardware/app MFA enforced for all staff and admins' },
          { key: 'uniquePasswords', label: 'Least-privilege RBAC and quarterly access reviews documented' },
          { key: 'updates', label: 'Patch management SLA (< 14 days for Critical / CISA KEV flaws)' },
          { key: 'backups', label: 'Immutable 3-2-1 backups isolated from domain admin credentials' },
          { key: 'dnsEmailAuth', label: 'SPF, DKIM, and DMARC (p=quarantine or p=reject) enforced on company domains' },
          { key: 'encryption', label: 'TLS 1.2/1.3, HSTS, and encrypted database backups verified' },
        ];

  const completedCount = assessmentQuestions.filter((q) => assessmentChecks[q.key]).length;
  const assessmentScore = Math.round((completedCount / assessmentQuestions.length) * 100);
  const assessmentRisk: 'Low' | 'Moderate' | 'Elevated' | 'High' =
    assessmentScore >= 85 ? 'Low' : assessmentScore >= 60 ? 'Moderate' : assessmentScore >= 40 ? 'Elevated' : 'High';

  const saveAndDownloadAssessment = () => {
    const gaps = assessmentQuestions.filter((q) => !assessmentChecks[q.key]).map((q) => `Missing control: ${q.label}`);
    const passed = assessmentQuestions.filter((q) => assessmentChecks[q.key]).map((q) => `Verified control: ${q.label}`);
    const findings = [...gaps, ...passed];

    try {
      const raw = localStorage.getItem('mkg_assessments');
      const existing = raw ? JSON.parse(raw) : [];
      const entry = {
        id: makeSafeId('assess'),
        type: assessmentType,
        scope: assessmentType === 'personal' ? 'Personal Digital Hygiene Audit' : 'Business Security Posture Review',
        score: assessmentScore,
        riskLevel: assessmentRisk,
        findings: findings.slice(0, 20),
        createdAt: new Date().toISOString(),
      };
      const updated = [entry, ...(Array.isArray(existing) ? existing : [])].slice(0, 20);
      localStorage.setItem('mkg_assessments', JSON.stringify(updated));
      setAssessmentSaved('Assessment saved to your Security Dashboard and PDF report generated.');
    } catch {
      setAssessmentSaved('PDF security risk assessment report generated.');
    }

    generateSecurityReportPdf({
      title: `${assessmentType === 'personal' ? 'Personal' : 'Business'} Security Risk Assessment`,
      scope: 'Authorized Self-Assessment · Megha Kumari Gupta Cyber Security',
      assessmentDate: new Date().toISOString().split('T')[0],
      riskLevel: assessmentRisk,
      score: assessmentScore,
      findings,
      recommendations: gaps.length
        ? gaps.map((g) => g.replace('Missing control: ', 'Implement: '))
        : ['All baseline defensive controls verified. Continue periodic monitoring and awareness reviews.'],
      methodology:
        'Evaluated against MKG Cyber Security defensive posture baselines covering identity hygiene, encryption, patching, email authentication, and resilient backups.',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-3 max-w-3xl">
        <p className="text-xs font-mono text-[#00D4FF]">MKG Defensive Diagnostics</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Cybersecurity Tools Center</h1>
        <p className="text-base text-slate-300 leading-relaxed">
          Defensive diagnostics for passwords, authorized websites, public DNS/RDAP records, hashing, privacy hygiene,
          and risk assessments. Only inspect systems you own or have explicit authorization to evaluate.
        </p>
      </div>

      {/* Tool Category Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-xl bg-[#0B1426] border border-white/10 w-fit">
        {[
          { id: 'password', label: 'Password Security', icon: Lock },
          { id: 'website', label: 'Website Security', icon: Globe },
          { id: 'network', label: 'Network & DNS', icon: Network },
          { id: 'privacy', label: 'Privacy & Phishing', icon: ShieldAlert },
          { id: 'assessment', label: 'Security Assessment', icon: ClipboardCheck },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSuite(tab.id as ToolSuite)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              suite === tab.id ? 'bg-[#1677FF] text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. PASSWORD SECURITY */}
      {suite === 'password' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="mkg-surface rounded-2xl p-7 space-y-5">
            <h2 className="font-display text-xl font-bold">Password Strength & Entropy Checker</h2>
            <p className="text-xs text-slate-400">
              Evaluated 100% locally in your browser. Passwords are never transmitted or stored.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">Test a sample password</label>
              <input
                type="text"
                value={pwInput}
                onChange={(e) => setPwInput(e.target.value)}
                placeholder="Type or generate a password..."
                className="w-full px-4 py-3 rounded-lg bg-[#070B14] border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-[#00D4FF]"
              />
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
                <p className="text-xs text-slate-400">Length</p>
                <p className="font-mono text-xl font-bold tabular-nums mt-1">{pwInput.length}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
                <p className="text-xs text-slate-400">Entropy</p>
                <p className="font-mono text-xl font-bold text-[#00D4FF] tabular-nums mt-1">{pwMetrics.entropy} bits</p>
              </div>
              <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
                <p className="text-xs text-slate-400">Strength</p>
                <p className="text-sm font-semibold text-white mt-1.5">{pwMetrics.level}</p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <p className="font-semibold text-white">Password Security Education</p>
              <ul className="list-disc pl-5 space-y-1 text-slate-400">
                <li>Target at least 60+ bits of entropy (14+ random characters) for important accounts.</li>
                <li>Never reuse passwords across sites; credential stuffing exploits breached third-party lists.</li>
                <li>Pair strong unique passwords with phishing-resistant MFA or passkeys.</li>
              </ul>
            </div>
          </div>

          <div className="mkg-surface rounded-2xl p-7 space-y-5">
            <h2 className="font-display text-xl font-bold">Cryptographic Password Generator</h2>
            <p className="text-xs text-slate-400">
              Uses browser <code className="text-[#00D4FF]">window.crypto.getRandomValues</code> for uniform randomness.
            </p>
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-2">
                <span>Length</span>
                <span className="font-mono text-[#00D4FF] tabular-nums">{genLength} characters</span>
              </div>
              <input
                type="range"
                min={10}
                max={40}
                value={genLength}
                onChange={(e) => setGenLength(Number(e.target.value))}
                className="w-full accent-[#1677FF]"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={genUpper} onChange={(e) => setGenUpper(e.target.checked)} />
                Uppercase
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={genNumbers} onChange={(e) => setGenNumbers(e.target.checked)} />
                Numbers
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={genSymbols} onChange={(e) => setGenSymbols(e.target.checked)} />
                Symbols
              </label>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={generateSecurePassword}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white"
              >
                <RefreshCw className="w-4 h-4" />
                Generate Password
              </button>
              {generatedPw && (
                <button
                  type="button"
                  onClick={handleCopyPw}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 text-sm font-medium text-white hover:bg-white/5"
                >
                  {copiedPw ? <Check className="w-4 h-4 text-[#00D4FF]" /> : <Copy className="w-4 h-4" />}
                  {copiedPw ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>

            {generatedPw && (
              <div className="p-4 rounded-xl bg-[#070B14] border border-[#00D4FF]/30 font-mono text-sm break-all text-[#00D4FF]">
                {generatedPw}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. WEBSITE SECURITY */}
      {suite === 'website' && (
        <div className="space-y-8">
          <div className="mkg-surface rounded-2xl p-7 space-y-5">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-xl font-bold">
                Website Security Header, HTTPS Certificate & Technology Inspector
              </h2>
              <p className="text-xs text-slate-400">
                Performs a passive HTTP GET and TLS handshake check on authorized public domains. Blocks private and
                internal network addresses.
              </p>
            </div>

            <form onSubmit={handleWebsiteInspect} className="flex flex-col sm:flex-row gap-3 max-w-2xl">
              <input
                type="text"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://example.org"
                required
                className="flex-1 px-4 py-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D4FF]"
              />
              <button
                type="submit"
                disabled={siteLoading}
                className="px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-60 text-sm font-semibold text-white whitespace-nowrap"
              >
                {siteLoading ? 'Inspecting...' : 'Inspect Authorized Site'}
              </button>
            </form>

            {siteError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
                {siteError}
              </div>
            )}

            {siteResult && (
              <div className="space-y-6 pt-4 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 text-sm">
                    <p className="font-mono text-[#00D4FF]">
                      Target: {siteResult.finalUrl} · HTTP {siteResult.statusCode} · IP {siteResult.resolvedIp}
                    </p>
                    <p className="text-slate-300">
                      Header Coverage: {siteResult.presentCount}/{siteResult.totalChecked} · Posture Indicator:{' '}
                      <strong className="text-white">{siteResult.riskLevel}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      generateSecurityReportPdf({
                        title: `Website Security Header Inspection: ${siteResult.target}`,
                        scope: `Passive HTTP & TLS inspection of ${siteResult.finalUrl}`,
                        assessmentDate: new Date().toISOString().split('T')[0],
                        riskLevel: siteResult.riskLevel,
                        findings: siteResult.headers.map(
                          (h) => `${h.name}: ${h.value ? `Present (${h.value})` : 'Missing'}`,
                        ),
                        recommendations: siteResult.headers
                          .filter((h) => !h.value)
                          .map((h) => `Configure ${h.name} — ${h.purpose}`),
                        methodology: siteResult.disclaimer,
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF Report
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {siteResult.headers.map((h) => (
                    <div key={h.name} className="p-4 rounded-xl bg-[#070B14] border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-xs font-semibold text-white">{h.name}</p>
                        <span
                          className={`text-xs font-medium ${
                            h.value ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {h.value ? 'Present' : 'Missing'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{h.purpose}</p>
                      {h.value && <p className="font-mono text-[11px] text-[#00D4FF] break-all pt-1">{h.value}</p>}
                    </div>
                  ))}
                </div>

                {siteResult.tls && (
                  <div className="p-5 rounded-xl bg-[#070B14] border border-white/10 space-y-2">
                    <h3 className="font-display text-sm font-semibold text-white">HTTPS / TLS Certificate Details</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-slate-300">
                      <div>
                        <span className="text-slate-500 block">Protocol</span>
                        <span className="font-mono">{String(siteResult.tls.protocol)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Issuer</span>
                        <span>{String(siteResult.tls.issuerO)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Valid From</span>
                        <span className="font-mono">{String(siteResult.tls.validFrom)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Valid To</span>
                        <span className="font-mono">{String(siteResult.tls.validTo)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {siteResult.techHints.length > 0 && (
                  <div className="p-4 rounded-xl bg-[#070B14] border border-white/10 text-xs text-slate-300 space-y-1">
                    <p className="font-semibold text-white">Passive Header Technology Signals</p>
                    {siteResult.techHints.map((hint) => (
                      <p key={hint} className="font-mono text-slate-400">
                        {hint}
                      </p>
                    ))}
                  </div>
                )}

                <p className="text-xs text-slate-400 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{siteResult.disclaimer}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. NETWORK & DNS */}
      {suite === 'network' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="mkg-surface rounded-2xl p-7 space-y-4">
            <h2 className="font-display text-xl font-bold">DNS Records, SPF & DMARC Lookup</h2>
            <form onSubmit={handleDnsLookup} className="flex gap-3">
              <input
                type="text"
                value={dnsDomain}
                onChange={(e) => setDnsDomain(e.target.value)}
                placeholder="example.org"
                required
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <button
                type="submit"
                disabled={dnsLoading}
                className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-sm font-semibold text-white whitespace-nowrap"
              >
                {dnsLoading ? 'Querying...' : 'Lookup DNS'}
              </button>
            </form>
            {dnsError && <p className="text-xs text-rose-400">{dnsError}</p>}
            {dnsResult && (
              <div className="space-y-3 text-xs bg-[#070B14] p-4 rounded-xl border border-white/10">
                <p className="font-mono text-[#00D4FF]">{dnsResult.domain}</p>
                <p className="text-slate-300">{dnsResult.emailAuthentication.recommendation}</p>
                <div className="space-y-1.5 font-mono text-slate-400">
                  <p>A: {dnsResult.records.a.join(', ') || 'None'}</p>
                  <p>AAAA: {dnsResult.records.aaaa.join(', ') || 'None'}</p>
                  <p>NS: {dnsResult.records.ns.join(', ') || 'None'}</p>
                  <p>
                    MX: {dnsResult.records.mx.map((m) => `${m.exchange} (pri ${m.priority})`).join(', ') || 'None'}
                  </p>
                  <p>DMARC: {dnsResult.records.dmarc.join(' | ') || 'Not published'}</p>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-8">
            <div className="mkg-surface rounded-2xl p-7 space-y-4">
              <h2 className="font-display text-xl font-bold">Domain RDAP / WHOIS Information</h2>
              <form onSubmit={handleWhoisLookup} className="flex gap-3">
                <input
                  type="text"
                  value={whoisDomain}
                  onChange={(e) => setWhoisDomain(e.target.value)}
                  placeholder="example.org"
                  required
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
                <button
                  type="submit"
                  disabled={whoisLoading}
                  className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-sm font-semibold text-white whitespace-nowrap"
                >
                  {whoisLoading ? 'Loading...' : 'Lookup RDAP'}
                </button>
              </form>
              {whoisError && <p className="text-xs text-rose-400">{whoisError}</p>}
              {whoisResult && (
                <div className="space-y-2 text-xs bg-[#070B14] p-4 rounded-xl border border-white/10">
                  <p className="font-mono text-[#00D4FF]">
                    {whoisResult.domain} · {whoisResult.source}
                  </p>
                  <p className="text-slate-300">Status: {whoisResult.status.join(', ') || 'N/A'}</p>
                  <p className="text-slate-400 font-mono">
                    Nameservers: {whoisResult.nameservers.join(', ') || 'N/A'}
                  </p>
                  {whoisResult.events.slice(0, 4).map((ev) => (
                    <p key={ev.action} className="text-slate-400 font-mono">
                      {ev.action}: {ev.date}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="mkg-surface rounded-2xl p-7 space-y-4">
              <h2 className="font-display text-xl font-bold">Public IP & Network Allocation Lookup</h2>
              <form onSubmit={handleIpLookup} className="flex gap-3">
                <input
                  type="text"
                  value={ipQuery}
                  onChange={(e) => setIpQuery(e.target.value)}
                  placeholder="Leave blank for your current IP or enter 8.8.8.8"
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
                />
                <button
                  type="submit"
                  disabled={ipLoading}
                  className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-sm font-semibold text-white whitespace-nowrap"
                >
                  {ipLoading ? 'Checking...' : 'Check IP'}
                </button>
              </form>
              {ipError && <p className="text-xs text-rose-400">{ipError}</p>}
              {ipResult && (
                <div className="space-y-1.5 text-xs bg-[#070B14] p-4 rounded-xl border border-white/10">
                  <p className="font-mono text-[#00D4FF]">
                    IP: {ipResult.ip} · {ipResult.source}
                  </p>
                  <p className="text-slate-300">
                    Network: {ipResult.networkName} · Country: {ipResult.country}
                  </p>
                  <p className="text-slate-400">Status: {ipResult.status}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. PRIVACY & PHISHING */}
      {suite === 'privacy' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="mkg-surface rounded-2xl p-7 space-y-4">
            <h2 className="font-display text-xl font-bold">URL Safety & Structural Analyzer</h2>
            <form onSubmit={handleUrlCheck} className="flex gap-3">
              <input
                type="text"
                value={urlCheckInput}
                onChange={(e) => setUrlCheckInput(e.target.value)}
                placeholder="https://example.org/login"
                required
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
              />
              <button
                type="submit"
                disabled={urlLoading}
                className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-sm font-semibold text-white whitespace-nowrap"
              >
                {urlLoading ? 'Analyzing...' : 'Analyze URL'}
              </button>
            </form>
            {urlError && <p className="text-xs text-rose-400">{urlError}</p>}
            {urlResult && (
              <div className="space-y-3 text-xs bg-[#070B14] p-4 rounded-xl border border-white/10">
                <p className="font-mono text-[#00D4FF]">
                  Host: {urlResult.hostname} · DNS Resolved: {urlResult.dnsResolved ? 'Yes' : 'No'} · Indicator:{' '}
                  {urlResult.riskLevel}
                </p>
                {urlResult.findings.length === 0 ? (
                  <p className="text-slate-300">
                    No structural URL red flags detected (Punycode, embedded credentials, raw IP, or HTTP).
                  </p>
                ) : (
                  urlResult.findings.map((f) => (
                    <div key={f.indicator} className="p-2.5 rounded-lg bg-white/5">
                      <p className="font-semibold text-amber-300">
                        {f.indicator} ({f.severity})
                      </p>
                      <p className="text-slate-300 mt-0.5">{f.detail}</p>
                    </div>
                  ))
                )}
                <p className="text-slate-400">{urlResult.disclaimer}</p>
              </div>
            )}

            <div className="pt-4 border-t border-white/10 space-y-3">
              <h3 className="font-display text-base font-semibold">Phishing Awareness Message Analyzer</h3>
              <input
                type="text"
                value={phishingSender}
                onChange={(e) => setPhishingSender(e.target.value)}
                placeholder="Sender email (optional, e.g. alert@example-bank-support.com)"
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
              />
              <textarea
                rows={3}
                value={phishingText}
                onChange={(e) => setPhishingText(e.target.value)}
                placeholder="Paste suspicious email text locally to check for social engineering cues..."
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 text-xs text-white"
              />
              {phishingText && (
                <div className="text-xs space-y-1">
                  {phishingSignals.length > 0 ? (
                    phishingSignals.map((sig) => (
                      <p key={sig} className="text-amber-300">
                        • {sig}
                      </p>
                    ))
                  ) : (
                    <p className="text-slate-400">
                      No common urgency or credential-lure phrases matched locally. Still verify the sender domain
                      independently.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mkg-surface rounded-2xl p-7 space-y-5">
            <h2 className="font-display text-xl font-bold">SHA-256 Hash Generator & Verification</h2>
            <textarea
              rows={3}
              value={hashInput}
              onChange={(e) => computeSha256(e.target.value)}
              placeholder="Enter text or artifact content to compute SHA-256 digest..."
              className="w-full px-4 py-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
            {sha256Output && (
              <div className="p-3 rounded-lg bg-[#070B14] border border-[#00D4FF]/30 font-mono text-xs break-all text-[#00D4FF]">
                {sha256Output}
              </div>
            )}
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Verify against expected SHA-256 hash</label>
              <input
                type="text"
                value={hashVerifyInput}
                onChange={(e) => setHashVerifyInput(e.target.value)}
                placeholder="Paste expected 64-character hex digest..."
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 font-mono text-xs text-white"
              />
              {hashVerifyInput && sha256Output && (
                <p
                  className={`text-xs mt-2 font-medium ${
                    hashVerifyInput.trim().toLowerCase() === sha256Output.toLowerCase()
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {hashVerifyInput.trim().toLowerCase() === sha256Output.toLowerCase()
                    ? 'Exact SHA-256 match verified.'
                    : 'Hash mismatch — content differs from expected digest.'}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-slate-300">
              <h3 className="font-display text-base font-semibold text-white">Browser Privacy Snapshot</h3>
              <div className="grid grid-cols-2 gap-2 font-mono text-slate-400">
                <p>Secure Context (HTTPS): {String(browserSnapshot.isSecureContext)}</p>
                <p>Cookies Enabled: {String(browserSnapshot.cookiesEnabled)}</p>
                <p>Do Not Track: {String(browserSnapshot.doNotTrack)}</p>
                <p>Platform: {browserSnapshot.platform}</p>
              </div>
              <p className="text-slate-400 pt-1">
                Metadata Privacy Tip: Strip EXIF GPS location and camera metadata before publishing images publicly.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 5. SECURITY ASSESSMENT */}
      {suite === 'assessment' && (
        <div className="mkg-surface rounded-2xl p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold">Interactive Security Risk Assessment</h2>
              <p className="text-sm text-slate-300 mt-1">
                Evaluate defensive readiness and export an official MKG Cyber Security PDF report.
              </p>
            </div>
            <div className="flex gap-2 p-1 rounded-lg bg-[#070B14] border border-white/10">
              <button
                type="button"
                onClick={() => setAssessmentType('personal')}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
                  assessmentType === 'personal' ? 'bg-[#1677FF] text-white' : 'text-slate-400'
                }`}
              >
                Personal Security
              </button>
              <button
                type="button"
                onClick={() => setAssessmentType('business')}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
                  assessmentType === 'business' ? 'bg-[#1677FF] text-white' : 'text-slate-400'
                }`}
              >
                Business Security
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {assessmentQuestions.map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-3 p-4 rounded-xl bg-[#070B14] border border-white/10 cursor-pointer hover:border-[#1677FF]/50"
              >
                <input
                  type="checkbox"
                  checked={Boolean(assessmentChecks[item.key])}
                  onChange={(e) =>
                    setAssessmentChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="mt-1 accent-[#1677FF]"
                />
                <span className="text-sm text-slate-200">{item.label}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-6 pt-4 border-t border-white/10">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-xs text-slate-400">Readiness Score</p>
                <p className="font-mono text-2xl font-bold text-[#00D4FF] tabular-nums">{assessmentScore}/100</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Estimated Risk</p>
                <p className="font-display text-lg font-bold text-white">{assessmentRisk}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={saveAndDownloadAssessment}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white"
            >
              <Download className="w-4 h-4" />
              Save & Download PDF Report
            </button>
          </div>
          {assessmentSaved && <p className="text-xs text-[#00D4FF]">{assessmentSaved}</p>}
        </div>
      )}
    </div>
  );
};
