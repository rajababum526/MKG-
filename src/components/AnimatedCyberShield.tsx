import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Globe, Lock, Radar, ArrowRight } from 'lucide-react';
import founderPortrait from '../assets/images/megha_kumari_gupta_portrait.jpg';

interface DefenseLayer {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  controls: string[];
  actionLabel: string;
  path: string;
  icon: React.FC<{ className?: string }>;
}

const DEFENSE_LAYERS: DefenseLayer[] = [
  {
    id: 'perimeter',
    index: '01',
    title: 'Transport & HTTP Header Hardening',
    subtitle: 'TLS 1.3 · HSTS · CSP · Clickjacking Protection',
    description:
      'Verify TLS certificates, strict transport enforcement, content security policies, and passive technology exposure across authorized public domains.',
    controls: [
      'Strict-Transport-Security validation',
      'Content-Security-Policy & X-Frame-Options audit',
      'Live TLS handshake & issuer inspection',
    ],
    actionLabel: 'Inspect Website Headers',
    path: '/tools',
    icon: Globe,
  },
  {
    id: 'identity',
    index: '02',
    title: 'DNS, SPF & DMARC Spoof Prevention',
    subtitle: 'Email Authentication · RDAP · IP Allocation',
    description:
      'Protect institutional domains from impersonation and phishing campaigns by auditing DNS records, SPF sender policies, DMARC enforcement, and public RDAP data.',
    controls: [
      'A, AAAA, MX, NS & TXT DNS lookups',
      'SPF & DMARC enforcement verification',
      'Public RDAP domain & IP network tracing',
    ],
    actionLabel: 'Audit Domain & DNS',
    path: '/tools',
    icon: ShieldCheck,
  },
  {
    id: 'crypto',
    index: '03',
    title: 'Client-Side Cryptography & Hygiene',
    subtitle: 'CSPRNG Passwords · SHA-256 · Phishing Defense',
    description:
      'Generate high-entropy credentials, verify artifact integrity using browser WebCrypto SHA-256 digests, and inspect suspicious phishing messages locally.',
    controls: [
      'Zero-transmission password entropy audit',
      'Browser WebCrypto SHA-256 hash verification',
      'Local social-engineering phishing signal detector',
    ],
    actionLabel: 'Open Privacy & Crypto Tools',
    path: '/tools',
    icon: Lock,
  },
  {
    id: 'intel',
    index: '04',
    title: 'Live Threat Intelligence & AI Guidance',
    subtitle: 'CISA KEV · NIST NVD 2.0 · MKG Cyber AI',
    description:
      'Correlate actively exploited vulnerabilities from CISA KEV and NIST NVD 2.0 with step-by-step defensive remediation guidance from MKG Cyber AI.',
    controls: [
      'Confirmed active exploitation feed (CISA KEV)',
      'Public CVE severity scoring (NIST NVD 2.0)',
      'Server-secured MKG Cyber AI defensive chat',
    ],
    actionLabel: 'Open Threat Intelligence',
    path: '/threat-intelligence',
    icon: Radar,
  },
];

export const AnimatedCyberShield: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [activeId, setActiveId] = useState<string>('perimeter');
  const activeLayer = DEFENSE_LAYERS.find((l) => l.id === activeId) || DEFENSE_LAYERS[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      {/* Left: Animated Concentric Cyber Shield */}
      <div className="lg:col-span-5 flex items-center justify-center py-6">
        <div className="relative w-72 h-72 sm:w-88 sm:h-88 flex items-center justify-center">
          {/* Outer rotating orbital telemetry ring */}
          <svg
            viewBox="0 0 320 320"
            className="absolute inset-0 w-full h-full animate-mkg-spin pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="160"
              cy="160"
              r="148"
              fill="none"
              stroke="rgba(22, 119, 255, 0.35)"
              strokeWidth="1.5"
              strokeDasharray="10 14 40 14"
            />
            <circle cx="160" cy="12" r="4" fill="#00D4FF" />
            <circle cx="308" cy="160" r="3.5" fill="#1677FF" />
            <circle cx="160" cy="308" r="3.5" fill="#8055FF" />
          </svg>

          {/* Counter-rotating inner perimeter ring */}
          <svg
            viewBox="0 0 320 320"
            className="absolute inset-4 w-[calc(100%-2rem)] h-[calc(100%-2rem)] animate-mkg-spin-reverse pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="160"
              cy="160"
              r="134"
              fill="none"
              stroke="rgba(0, 212, 255, 0.3)"
              strokeWidth="1.2"
              strokeDasharray="4 10"
            />
            <circle cx="28" cy="160" r="3" fill="#00D4FF" />
            <circle cx="292" cy="160" r="3" fill="#00D4FF" />
          </svg>

          {/* Radar Sweep Sector */}
          <div
            className="absolute inset-8 rounded-full animate-mkg-spin pointer-events-none opacity-45"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(0, 212, 255, 0.32) 0deg, rgba(22, 119, 255, 0.08) 55deg, transparent 90deg, transparent 360deg)',
            }}
            aria-hidden="true"
          />

          {/* Center MKG Portrait Shield Core */}
          <motion.div
            whileHover={{ scale: 1.03 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1 bg-gradient-to-tr from-[#1677FF] via-[#00D4FF] to-[#8055FF] shadow-[0_0_45px_rgba(22,119,255,0.35)] animate-mkg-float"
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-[#070B14] border-2 border-[#070B14]">
              <img
                src={founderPortrait}
                alt="Megha Kumari Gupta Cyber Security Shield Core"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </motion.div>

          {/* Interactive Layer Anchor Nodes */}
          {DEFENSE_LAYERS.map((layer, idx) => {
            const positions = [
              'top-1 left-1/2 -translate-x-1/2',
              'right-1 top-1/2 -translate-y-1/2',
              'bottom-1 left-1/2 -translate-x-1/2',
              'left-1 top-1/2 -translate-y-1/2',
            ];
            const isSelected = layer.id === activeId;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setActiveId(layer.id)}
                className={`absolute ${positions[idx]} z-20 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#1677FF] text-white shadow-lg shadow-[#1677FF]/40'
                    : 'bg-[#0B1426] border border-white/15 text-slate-300 hover:border-[#00D4FF]/60 hover:text-white'
                }`}
              >
                {layer.index}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Interactive Layer Tabs & Details */}
      <div className="lg:col-span-7 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {DEFENSE_LAYERS.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => setActiveId(layer.id)}
              className={`px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors text-left truncate ${
                activeId === layer.id
                  ? 'bg-[#1677FF] text-white'
                  : 'bg-[#0B1426] border border-white/10 text-slate-300 hover:text-white hover:border-white/25'
              }`}
            >
              {layer.index}. {layer.title.split(' ')[0]}
            </button>
          ))}
        </div>

        <motion.div
          key={activeLayer.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mkg-surface-elevated rounded-2xl p-7 space-y-5"
        >
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#1677FF]/15 border border-[#1677FF]/40 flex items-center justify-center shrink-0">
              <activeLayer.icon className="w-5 h-5 text-[#00D4FF]" />
            </div>
            <div>
              <p className="text-xs font-mono text-[#00D4FF]">{activeLayer.subtitle}</p>
              <h3 className="font-display text-2xl font-bold text-white mt-1">{activeLayer.title}</h3>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{activeLayer.description}</p>

          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {activeLayer.controls.map((ctrl) => (
              <li key={ctrl} className="p-3.5 rounded-xl bg-[#070B14] border border-white/10 text-xs text-slate-200">
                {ctrl}
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate(activeLayer.path)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap"
            >
              {activeLayer.actionLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
