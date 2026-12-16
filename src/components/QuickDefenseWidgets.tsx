import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import {
  Globe,
  Lock,
  Radar,
  Bot,
  RefreshCw,
  Copy,
  Check,
  Download,
  ExternalLink,
  ArrowRight,
  Send,
} from 'lucide-react';
import { generateSecurityReportPdf } from '../lib/pdfReport';

interface QuickDefenseWidgetsProps {
  onNavigate: (path: string) => void;
}

type WorkbenchTab = 'website' | 'password' | 'threats' | 'ai';

export const QuickDefenseWidgets: React.FC<QuickDefenseWidgetsProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('website');

  // Tab 1: Website Header & TLS Quick Inspector
  const [siteUrl, setSiteUrl] = useState('https://cloudflare.com');
  const [siteLoading, setSiteLoading] = useState(false);
  const [siteError, setSiteError] = useState('');
  const [siteResult, setSiteResult] = useState<{
    target: string;
    finalUrl: string;
    statusCode: number;
    resolvedIp: string;
    presentCount: number;
    totalChecked: number;
    riskLevel: string;
    headers: Array<{ name: string; value: string | null; purpose: string }>;
    tls: Record<string, unknown> | null;
    disclaimer: string;
  } | null>(null);

  // Tab 2: Live Password Studio
  const [pwValue, setPwValue] = useState('');
  const [pwCopied, setPwCopied] = useState(false);

  // Tab 3: Live CISA KEV Advisories
  const [threatsLoading, setThreatsLoading] = useState(false);
  const [threatsError, setThreatsError] = useState('');
  const [kevPreview, setKevPreview] = useState<
    Array<{
      cveID: string;
      vendorProject: string;
      product: string;
      vulnerabilityName: string;
      dateAdded: string;
      sourceUrl: string;
    }>
  >([]);

  // Tab 4: Live MKG Cyber AI Quick Ask
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (activeTab === 'threats' && kevPreview.length === 0 && !threatsLoading) {
      loadLiveThreats();
    }
  }, [activeTab]);

  const inspectWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSiteLoading(true);
    setSiteError('');
    try {
      const res = await fetch('/api/tools/website-inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: siteUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to inspect domain.');
      setSiteResult(data);
    } catch (err) {
      setSiteError(err instanceof Error ? err.message : 'Inspection failed.');
    } finally {
      setSiteLoading(false);
    }
  };

  const generatePassword = () => {
    const charset = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%^&*()-_=+';
    const arr = new Uint32Array(20);
    window.crypto.getRandomValues(arr);
    let out = '';
    for (let i = 0; i < arr.length; i++) out += charset[arr[i] % charset.length];
    setPwValue(out);
    setPwCopied(false);
  };

  const calcEntropy = (pw: string) => {
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/[0-9]/.test(pw)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(pw)) pool += 32;
    return pw.length && pool ? Math.round(pw.length * Math.log2(pool) * 10) / 10 : 0;
  };
  const entropy = calcEntropy(pwValue);
  const entropyPct = Math.min(100, Math.round((entropy / 110) * 100));

  const loadLiveThreats = async () => {
    setThreatsLoading(true);
    setThreatsError('');
    try {
      const res = await fetch('/api/threats/live');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to fetch feeds.');
      setKevPreview(Array.isArray(data.kevItems) ? data.kevItems.slice(0, 6) : []);
    } catch (err) {
      setThreatsError(err instanceof Error ? err.message : 'Unable to reach CISA feed.');
    } finally {
      setThreatsLoading(false);
    }
  };

  const askQuickAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: aiQuestion.trim(), history: [] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI service unavailable.');
      setAiAnswer(String(data.reply || ''));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach MKG Cyber AI.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="mkg-surface-elevated rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-mono text-[#00D4FF]">Interactive Live Security Workbench</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Test Real Security Controls Directly Below
          </h2>
        </div>

        {/* Segmented Control Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#070B14] border border-white/10">
          {[
            { id: 'website', label: 'Website & TLS Check', icon: Globe },
            { id: 'password', label: 'Password Studio', icon: Lock },
            { id: 'threats', label: 'Live CISA KEV Feed', icon: Radar },
            { id: 'ai', label: 'Quick Ask MKG AI', icon: Bot },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as WorkbenchTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id ? 'bg-[#1677FF] text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'website' && (
          <motion.div
            key="website"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <form onSubmit={inspectWebsite} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://example.org"
                required
                className="flex-1 px-4 py-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D4FF]"
              />
              <button
                type="submit"
                disabled={siteLoading}
                className="px-6 py-3 rounded-xl bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-60 text-sm font-semibold text-white whitespace-nowrap"
              >
                {siteLoading ? 'Inspecting Live...' : 'Run Header & TLS Check'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/tools')}
                className="px-4 py-3 rounded-xl border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-slate-200 whitespace-nowrap"
              >
                Full Tools Suite
              </button>
            </form>

            {siteError && (
              <p className="text-xs text-rose-300 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30">{siteError}</p>
            )}

            {siteResult ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#070B14] border border-white/10">
                  <div className="space-y-1 text-xs">
                    <p className="font-mono text-[#00D4FF]">
                      {siteResult.finalUrl} · HTTP {siteResult.statusCode} · IP {siteResult.resolvedIp}
                    </p>
                    <p className="text-slate-300">
                      Headers Present: {siteResult.presentCount}/{siteResult.totalChecked} · Posture:{' '}
                      <strong className="text-white">{siteResult.riskLevel}</strong>
                      {siteResult.tls ? ` · TLS ${String(siteResult.tls.protocol)}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      generateSecurityReportPdf({
                        title: `Website Security Check: ${siteResult.target}`,
                        scope: `Passive HTTP & TLS check of ${siteResult.finalUrl}`,
                        assessmentDate: new Date().toISOString().split('T')[0],
                        riskLevel: siteResult.riskLevel,
                        findings: siteResult.headers.map(
                          (h) => `${h.name}: ${h.value ? 'Present' : 'Missing'}`,
                        ),
                        recommendations: siteResult.headers
                          .filter((h) => !h.value)
                          .map((h) => `Configure ${h.name}`),
                        methodology: siteResult.disclaimer,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/15 text-xs font-semibold text-white hover:border-[#00D4FF]/60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export PDF
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {siteResult.headers.map((h) => (
                    <div key={h.name} className="p-3.5 rounded-xl bg-[#070B14] border border-white/10">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-white font-semibold truncate">{h.name}</span>
                        <span className={h.value ? 'text-emerald-400' : 'text-amber-400'}>
                          {h.value ? 'Present' : 'Missing'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{h.purpose}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-300">
                <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
                  <p className="font-semibold text-white">SSRF-Protected Inspection</p>
                  <p className="text-slate-400 mt-1">Blocks private RFC 1918, loopback, and metadata targets server-side.</p>
                </div>
                <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
                  <p className="font-semibold text-white">Live TLS Certificate Check</p>
                  <p className="text-slate-400 mt-1">Inspects issuer, TLS protocol version, and validity dates.</p>
                </div>
                <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
                  <p className="font-semibold text-white">Instant PDF Reports</p>
                  <p className="text-slate-400 mt-1">Export findings immediately as a clean MKG Cyber Security PDF.</p>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'password' && (
          <motion.div
            key="password"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={pwValue}
                onChange={(e) => setPwValue(e.target.value)}
                placeholder="Type any password or click Generate (100% browser-local)..."
                className="flex-1 px-4 py-3 rounded-xl bg-[#070B14] border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-[#00D4FF]"
              />
              <button
                type="button"
                onClick={generatePassword}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                Generate 20-Char Key
              </button>
              {pwValue && (
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(pwValue);
                    setPwCopied(true);
                    setTimeout(() => setPwCopied(false), 1500);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-white/15 text-xs font-semibold text-white"
                >
                  {pwCopied ? <Check className="w-4 h-4 text-[#00D4FF]" /> : <Copy className="w-4 h-4" />}
                  {pwCopied ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Estimated Cryptographic Entropy</span>
                <span className="font-mono text-[#00D4FF] tabular-nums">{entropy} bits</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#070B14] overflow-hidden border border-white/10">
                <motion.div
                  initial={false}
                  animate={{ scaleX: entropyPct / 100 }}
                  transition={{ duration: 0.25 }}
                  style={{ transformOrigin: 'left' }}
                  className={`h-full w-full ${
                    entropy >= 80 ? 'bg-emerald-400' : entropy >= 55 ? 'bg-[#00D4FF]' : 'bg-amber-400'
                  }`}
                />
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'threats' && (
          <motion.div
            key="threats"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-slate-300">
                Latest actively exploited vulnerabilities synced from CISA KEV Catalog:
              </p>
              <button
                type="button"
                onClick={loadLiveThreats}
                disabled={threatsLoading}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00D4FF] hover:text-white"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${threatsLoading ? 'animate-spin' : ''}`} />
                Refresh Feed
              </button>
            </div>
            {threatsError && <p className="text-xs text-rose-300">{threatsError}</p>}
            {threatsLoading ? (
              <p className="text-xs text-slate-400 py-4">Synchronizing live CISA advisories...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {kevPreview.map((item) => (
                  <div key={item.cveID} className="p-4 rounded-xl bg-[#070B14] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#00D4FF]">{item.cveID}</span>
                      <span className="text-slate-400">{item.dateAdded}</span>
                    </div>
                    <p className="text-xs font-semibold text-white line-clamp-2">
                      {item.vendorProject} {item.product} — {item.vulnerabilityName}
                    </p>
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#00D4FF] hover:underline"
                    >
                      NIST NVD Detail <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}
            <div>
              <button
                type="button"
                onClick={() => onNavigate('/threat-intelligence')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00D4FF] hover:text-white"
              >
                Explore Full Threat Intelligence & NVD Feed <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}

        {activeTab === 'ai' && (
          <motion.div
            key="ai"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <form onSubmit={askQuickAi} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="Ask MKG Cyber AI (e.g. How do I verify a suspicious banking email?)"
                required
                className="flex-1 px-4 py-3 rounded-xl bg-[#070B14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D4FF]"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-60 text-sm font-semibold text-white whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                {aiLoading ? 'Analyzing...' : 'Ask MKG AI'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/ai-assistant')}
                className="px-4 py-3 rounded-xl border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-slate-200 whitespace-nowrap"
              >
                Open Full Workspace
              </button>
            </form>
            {aiError && <p className="text-xs text-rose-300">{aiError}</p>}
            {aiAnswer && (
              <div className="p-5 rounded-xl bg-[#070B14] border border-white/10 text-sm text-slate-200 prose prose-invert prose-sm max-w-none max-h-72 overflow-y-auto">
                <ReactMarkdown>{aiAnswer}</ReactMarkdown>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
