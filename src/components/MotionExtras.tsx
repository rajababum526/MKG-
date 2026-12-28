import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring, AnimatePresence } from 'framer-motion';
import { ArrowUp, Search, ArrowRight, X, Shield, BookOpen, Bot, Radar, FileText, User } from 'lucide-react';

export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#1677FF] via-[#00D4FF] to-[#8055FF] z-50 pointer-events-none"
    />
  );
};

export const BackToTopRing: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const top = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setVisible(top > 380);
      setProgress(docHeight > 0 ? Math.min(1, top / docHeight) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 12 }}
          transition={{ duration: 0.2 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full bg-[#0B1426]/90 backdrop-blur-md flex items-center justify-center shadow-2xl hover:bg-[#1677FF]/20 transition-colors"
        >
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
            <circle cx="22" cy="22" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="#00D4FF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <ArrowUp className="w-4 h-4 text-white relative z-10" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};

export const TypewriterSubtitle: React.FC<{ phrases: string[] }> = ({ phrases }) => {
  const safePhrases = phrases.length > 0 ? phrases : ['Defensive Cybersecurity Platform'];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % safePhrases.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [safePhrases.length]);

  const current = safePhrases[idx % safePhrases.length];

  return (
    <div className="h-7 overflow-hidden flex items-center">
      <AnimatePresence mode="wait">
        <motion.p
          key={`${idx}-${current}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="text-sm font-mono text-[#00D4FF] truncate"
        >
          {current}
        </motion.p>
      </AnimatePresence>
    </div>
  );
};

export const TiltCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 5, ry: px * 5 });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 300ms cubic-bezier(0.16,1,0.3,1)' : 'transform 80ms linear',
      }}
      className={className}
    >
      {children}
    </div>
  );
};

interface CommandItem {
  label: string;
  desc: string;
  path: string;
  icon: React.FC<{ className?: string }>;
}

const COMMAND_ITEMS: CommandItem[] = [
  { label: 'Home', desc: 'Overview, animated shield, workbench & Founder CV', path: '/', icon: Shield },
  { label: 'Security Tools Center', desc: 'Password, HTTP header, TLS, DNS, RDAP & SHA-256 tools', path: '/tools', icon: Shield },
  { label: 'Loksewa PDF Notes Hub', desc: 'Browse, preview & download Loksewa IT & GK PDF notes', path: '/loksewa-notes', icon: BookOpen },
  { label: 'MKG Cyber AI Assistant', desc: 'Ask defensive cybersecurity questions via Gemini AI', path: '/ai-assistant', icon: Bot },
  { label: 'Threat Intelligence Center', desc: 'Live CISA KEV & NIST NVD vulnerability feeds', path: '/threat-intelligence', icon: Radar },
  { label: 'Security Dashboard', desc: 'Your saved diagnostic history & posture overview', path: '/security-dashboard', icon: Shield },
  { label: 'About Megha Kumari Gupta', desc: 'Biography, vision, and complete CV profile', path: '/about', icon: User },
  { label: 'Security News & Blog', desc: 'Briefings, advisories, and tutorials', path: '/news', icon: FileText },
  { label: 'Research & Reports', desc: 'Technical cybersecurity whitepapers', path: '/research', icon: FileText },
  { label: 'Community Forum', desc: 'Defensive security discussions', path: '/community', icon: User },
  { label: 'Documentation', desc: 'Methodology and authorized testing standards', path: '/documentation', icon: BookOpen },
  { label: 'Contact & Support', desc: 'Send inquiries or support tickets', path: '/contact', icon: FileText },
  { label: 'Responsible Disclosure', desc: 'Report security vulnerabilities responsibly', path: '/responsible-disclosure', icon: Shield },
];

export const CommandPalette: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}> = ({ open, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const filtered = COMMAND_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(query.trim().toLowerCase()) ||
      item.desc.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl mkg-surface-elevated rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
              <Search className="w-4 h-4 text-[#00D4FF] shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a tool, Loksewa notes, threat feed, or page..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick jump"
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <p className="text-xs text-slate-400 p-4 text-center">No matching sections found.</p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      onNavigate(item.path);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left hover:bg-[#1677FF]/15 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <item.icon className="w-4 h-4 text-[#00D4FF] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{item.label}</p>
                        <p className="text-xs text-slate-400 truncate">{item.desc}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#00D4FF] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
