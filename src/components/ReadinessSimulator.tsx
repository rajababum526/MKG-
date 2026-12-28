import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, CheckCircle2, ShieldAlert } from 'lucide-react';
import { generateSecurityReportPdf } from '../lib/pdfReport';

interface ControlItem {
  id: string;
  label: string;
  detail: string;
  weight: number;
}

const CONTROLS: ControlItem[] = [
  {
    id: 'mfa',
    label: 'Phishing-Resistant MFA / Passkeys',
    detail: 'Enabled on email, cloud, and banking accounts',
    weight: 22,
  },
  {
    id: 'passwords',
    label: 'Unique 14+ Character Passwords',
    detail: 'Managed securely with zero cross-site reuse',
    weight: 18,
  },
  {
    id: 'tls',
    label: 'HTTPS, HSTS & CSP Headers',
    detail: 'Hardened web transport and browser policies',
    weight: 18,
  },
  {
    id: 'dmarc',
    label: 'SPF, DKIM & DMARC Email Auth',
    detail: 'Stops lookalike domain spoofing attacks',
    weight: 16,
  },
  {
    id: 'patching',
    label: 'Automated OS & CISA KEV Patching',
    detail: 'Critical vulnerabilities patched within 14 days',
    weight: 14,
  },
  {
    id: 'backups',
    label: 'Encrypted Offline 3-2-1 Backups',
    detail: 'Tested regularly against ransomware recovery',
    weight: 12,
  },
];

export const ReadinessSimulator: React.FC = () => {
  const [active, setActive] = useState<Record<string, boolean>>({
    mfa: true,
    passwords: true,
    tls: true,
    dmarc: false,
    patching: false,
    backups: false,
  });

  const score = CONTROLS.reduce((sum, c) => sum + (active[c.id] ? c.weight : 0), 0);
  const riskLabel = score >= 82 ? 'Low Exposure' : score >= 58 ? 'Moderate Posture' : score >= 34 ? 'Elevated Risk' : 'High Risk';
  const strokeColor = score >= 82 ? '#10B981' : score >= 58 ? '#00D4FF' : '#F59E0B';

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - score / 100);

  const exportReport = () => {
    const passed = CONTROLS.filter((c) => active[c.id]).map((c) => `Active: ${c.label}`);
    const gaps = CONTROLS.filter((c) => !active[c.id]).map((c) => `Recommended: ${c.label} — ${c.detail}`);
    generateSecurityReportPdf({
      title: 'MKG Cyber Defense Readiness Simulation',
      scope: 'Interactive Control Coverage Snapshot',
      assessmentDate: new Date().toISOString().split('T')[0],
      riskLevel: riskLabel,
      score,
      findings: [...gaps, ...passed],
      recommendations: gaps.length
        ? gaps.map((g) => g.replace('Recommended: ', 'Enable '))
        : ['Strong defensive baseline verified across all 6 core control families.'],
      methodology:
        'Illustrative self-assessment covering MFA, credential hygiene, web headers, email authentication, patching, and backups.',
    });
  };

  return (
    <div className="mkg-surface-elevated rounded-2xl p-6 sm:p-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-4 flex flex-col items-center text-center space-y-4">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
              <circle cx="80" cy="80" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
              <motion.circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={strokeColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                animate={{ strokeDashoffset: targetOffset }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-bold text-white tabular-nums">{score}%</span>
              <span className="text-xs text-slate-400 mt-0.5">Coverage</span>
            </div>
          </div>

          <div className="space-y-1">
            <p className="font-display text-lg font-bold text-white">{riskLabel}</p>
            <p className="text-xs text-slate-400">Toggle controls to preview posture change</p>
          </div>

          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white transition-colors"
          >
            <Download className="w-4 h-4" />
            Export PDF Snapshot
          </button>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {CONTROLS.map((ctrl) => {
            const on = Boolean(active[ctrl.id]);
            return (
              <motion.button
                key={ctrl.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => setActive((prev) => ({ ...prev, [ctrl.id]: !prev[ctrl.id] }))}
                className={`text-left p-4 rounded-xl border transition-colors flex items-start gap-3 ${
                  on
                    ? 'bg-[#1677FF]/12 border-[#00D4FF]/50'
                    : 'bg-[#070B14] border-white/10 hover:border-white/25'
                }`}
              >
                {on ? (
                  <CheckCircle2 className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white leading-snug">{ctrl.label}</p>
                  <p className="text-xs text-slate-400 mt-1">{ctrl.detail}</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
