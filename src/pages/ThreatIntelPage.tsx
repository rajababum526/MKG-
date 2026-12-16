import React, { useState, useEffect } from 'react';
import { Radar, RefreshCw, ExternalLink, ShieldAlert, Search } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

interface KevItem {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
  knownRansomwareCampaignUse: string;
  source: string;
  sourceUrl: string;
}

interface CveItem {
  id: string;
  published: string;
  lastModified: string;
  description: string;
  severity: string;
  baseScore: number | null;
  source: string;
  sourceUrl: string;
}

interface ThreatIntelPageProps {
  mode?: 'intel' | 'security-dashboard';
  onNavigate?: (path: string) => void;
}

export const ThreatIntelPage: React.FC<ThreatIntelPageProps> = ({ mode = 'intel', onNavigate }) => {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [sourcesStatus, setSourcesStatus] = useState<{ cisaKev: string; nvdCve: string }>({
    cisaKev: '',
    nvdCve: '',
  });
  const [kevItems, setKevItems] = useState<KevItem[]>([]);
  const [cveItems, setCveItems] = useState<CveItem[]>([]);
  const [filterTab, setFilterTab] = useState<'all' | 'kev' | 'cve' | 'ransomware'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [localAssessments, setLocalAssessments] = useState<Array<Record<string, unknown>>>([]);
  const [localHistory, setLocalHistory] = useState<Array<Record<string, unknown>>>([]);

  const fetchFeeds = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/threats/live');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load live threat intelligence feeds.');
      setKevItems(Array.isArray(data.kevItems) ? data.kevItems : []);
      setCveItems(Array.isArray(data.cveItems) ? data.cveItems : []);
      setLastUpdated(String(data.lastUpdated || new Date().toISOString()));
      setSourcesStatus(data.sourcesStatus || { cisaKev: 'Unknown', nvdCve: 'Unknown' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Threat feed unavailable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeeds();
  }, []);

  useEffect(() => {
    if (mode !== 'security-dashboard') return;
    try {
      const rawAssessments = localStorage.getItem('mkg_assessments');
      const rawHistory = localStorage.getItem('mkg_tool_history');
      if (rawAssessments) {
        const parsed = JSON.parse(rawAssessments);
        if (Array.isArray(parsed)) setLocalAssessments(parsed);
      }
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) setLocalHistory(parsed);
      }
    } catch {
      // Ignore storage parsing errors
    }
  }, [mode]);

  const severityCounts = [
    {
      label: 'CISA KEV',
      count: kevItems.length,
    },
    {
      label: 'Critical CVEs',
      count: cveItems.filter((c) => c.severity === 'CRITICAL').length,
    },
    {
      label: 'High CVEs',
      count: cveItems.filter((c) => c.severity === 'HIGH').length,
    },
    {
      label: 'Medium/Other',
      count: cveItems.filter((c) => c.severity !== 'CRITICAL' && c.severity !== 'HIGH').length,
    },
  ];

  const q = searchTerm.trim().toLowerCase();
  const filteredKev = kevItems.filter((item) => {
    const matchesSearch =
      !q ||
      item.cveID.toLowerCase().includes(q) ||
      item.vendorProject.toLowerCase().includes(q) ||
      item.vulnerabilityName.toLowerCase().includes(q);
    const matchesRansom = filterTab !== 'ransomware' || item.knownRansomwareCampaignUse === 'Known';
    return matchesSearch && matchesRansom;
  });

  const filteredCve = cveItems.filter(
    (c) =>
      !q ||
      c.id.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.severity.toLowerCase().includes(q),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <p className="text-xs font-mono text-[#00D4FF]">
            {mode === 'security-dashboard'
              ? 'MKG Unified Posture & Advisory Console'
              : 'MKG Defensive Threat Intelligence Center'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {mode === 'security-dashboard' ? 'Security Dashboard' : 'Threat Intelligence & CVE Advisories'}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Aggregates official public advisories from CISA Known Exploited Vulnerabilities (confirmed active
            exploitation) and NIST NVD 2.0 (publicly reported CVE records).
          </p>
        </div>
        <button
          type="button"
          onClick={fetchFeeds}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white whitespace-nowrap self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Feeds
        </button>
      </div>

      {/* Personal Security Posture Summary if in Security Dashboard mode */}
      {mode === 'security-dashboard' && (
        <div className="mkg-surface rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold">Defensive Tool & Assessment Telemetry</h2>
              <p className="text-xs text-slate-400">
                Tracks your browser-saved website inspections, DNS audits, and risk assessment exports.
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/tools')}
                className="px-4 py-2 rounded-lg bg-[#1677FF] text-xs font-semibold text-white"
              >
                Run New Security Check
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
              <p className="text-xs text-slate-400">Saved Assessments</p>
              <p className="font-mono text-2xl font-bold tabular-nums mt-1">{localAssessments.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
              <p className="text-xs text-slate-400">Tool Diagnostic Runs</p>
              <p className="font-mono text-2xl font-bold text-[#00D4FF] tabular-nums mt-1">{localHistory.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#070B14] border border-white/10">
              <p className="text-xs text-slate-400">Latest Assessment Risk</p>
              <p className="font-display text-lg font-bold text-white mt-1.5">
                {localAssessments[0] ? String(localAssessments[0].riskLevel) : 'No runs yet'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Source Status & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 mkg-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Radar className="w-5 h-5 text-[#00D4FF]" />
            <h2 className="font-display text-lg font-bold">Source Verification & Freshness</h2>
          </div>
          <div className="space-y-2 text-xs text-slate-300">
            <p>
              CISA KEV Status: <span className="font-mono text-[#00D4FF]">{sourcesStatus.cisaKev || 'Loading...'}</span>
            </p>
            <p>
              NIST NVD 2.0 Status:{' '}
              <span className="font-mono text-[#00D4FF]">{sourcesStatus.nvdCve || 'Loading...'}</span>
            </p>
            <p>
              Last Updated:{' '}
              <span className="font-mono text-slate-400">
                {lastUpdated ? new Date(lastUpdated).toLocaleString() : 'Synchronizing'}
              </span>
            </p>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed border-t border-white/10 pt-3">
            Attribution Notice: CISA KEV entries represent independently confirmed active exploitation. NVD entries
            reflect public vulnerability disclosures and CVSS base metrics.
          </p>
        </div>

        <div className="lg:col-span-7 mkg-surface rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold mb-4">Advisory Distribution (Current Feed)</h2>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityCounts}>
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1426',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#1677FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Feeds' },
            { id: 'kev', label: 'CISA KEV (Exploited)' },
            { id: 'cve', label: 'NIST NVD CVEs' },
            { id: 'ransomware', label: 'Ransomware-Linked' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id as typeof filterTab)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                filterTab === tab.id
                  ? 'bg-[#1677FF] text-white'
                  : 'bg-[#0B1426] border border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by CVE ID, vendor, keyword..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0B1426] border border-white/15 text-xs text-white"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">{errorMsg}</div>
      )}

      {/* CISA KEV Advisories */}
      {(filterTab === 'all' || filterTab === 'kev' || filterTab === 'ransomware') && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#00D4FF]" />
            CISA Known Exploited Vulnerabilities ({filteredKev.length})
          </h2>
          {loading ? (
            <div className="mkg-surface rounded-xl p-6 text-sm text-slate-400">Loading CISA KEV catalog...</div>
          ) : filteredKev.length === 0 ? (
            <div className="mkg-surface rounded-xl p-6 text-sm text-slate-400">
              No matching CISA KEV advisories available right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredKev.map((item) => (
                <div key={item.cveID} className="mkg-surface rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#00D4FF]">{item.cveID}</span>
                    <span className="text-slate-400">
                      Added {item.dateAdded} · Ransomware: {item.knownRansomwareCampaignUse}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {item.vendorProject} {item.product} — {item.vulnerabilityName}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.shortDescription}</p>
                  <p className="text-xs text-amber-300">Required Action: {item.requiredAction}</p>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#00D4FF] hover:underline pt-1"
                  >
                    Reference: {item.source} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* NIST NVD CVEs */}
      {(filterTab === 'all' || filterTab === 'cve') && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold">NIST NVD Public CVE Feed ({filteredCve.length})</h2>
          {loading ? (
            <div className="mkg-surface rounded-xl p-6 text-sm text-slate-400">Loading NIST NVD CVEs...</div>
          ) : filteredCve.length === 0 ? (
            <div className="mkg-surface rounded-xl p-6 text-sm text-slate-400">
              No matching NVD CVE entries returned.
            </div>
          ) : (
            <div className="divide-y divide-white/10 mkg-surface rounded-2xl overflow-hidden">
              {filteredCve.map((cve) => (
                <div key={cve.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-white">
                      {cve.id} · Severity: {cve.severity}
                      {cve.baseScore !== null ? ` (${cve.baseScore})` : ''}
                    </span>
                    <span className="text-slate-400">
                      Published {cve.published ? cve.published.split('T')[0] : 'N/A'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">{cve.description}</p>
                  <a
                    href={cve.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#00D4FF] hover:underline"
                  >
                    {cve.source} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
