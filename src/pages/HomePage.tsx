import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Lock,
  Globe,
  Bot,
  Radar,
  ArrowRight,
  ChevronDown,
  FileText,
  CheckCircle2,
  Shield,
  Network,
  KeyRound,
  Activity,
  Users,
  BookOpen,
  Download,
} from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isValidEmail, makeSafeId, sanitizeText } from '../lib/validation';
import { INITIAL_ARTICLES } from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import { CyberLiveCanvas } from '../components/CyberLiveCanvas';
import { AnimatedCyberShield } from '../components/AnimatedCyberShield';
import { QuickDefenseWidgets } from '../components/QuickDefenseWidgets';
import { FounderCvSection } from '../components/FounderCvSection';
import { TypewriterSubtitle, TiltCard } from '../components/MotionExtras';
import { ReadinessSimulator } from '../components/ReadinessSimulator';
import founderPortrait from '../assets/images/megha_kumari_gupta_portrait.jpg';
import heroShieldImg from '../assets/images/mkg_hero_shield_1797401147542.jpg';
import threatIntelImg from '../assets/images/mkg_threat_intel_1797401149166.jpg';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const sectionReveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.12 },
  transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
};

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { content, loksewaNotes, unlockAdmin } = useSiteContent();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newsletterEmail.trim();
    if (!raw) {
      setNewsletterStatus('error');
      setNewsletterMessage('Please enter a valid email address.');
      return;
    }

    if (!isValidEmail(raw)) {
      setNewsletterStatus('loading');
      setNewsletterMessage('');
      const adminRes = await unlockAdmin(raw);
      if (adminRes.ok) {
        setNewsletterEmail('');
        setNewsletterStatus('idle');
        onNavigate('/admin');
        return;
      }
      setNewsletterStatus('error');
      setNewsletterMessage(
        adminRes.status && adminRes.status !== 401
          ? adminRes.error || 'Please try again in a moment.'
          : 'Please enter a valid email address.',
      );
      return;
    }

    setNewsletterStatus('loading');
    try {
      const id = makeSafeId('sub');
      await setDoc(doc(db, 'newsletter_subscribers', id), {
        email: sanitizeText(raw.toLowerCase(), 160),
        subscribedAt: serverTimestamp(),
      });
      setNewsletterStatus('success');
      setNewsletterMessage('Subscribed to Megha Kumari Gupta Cyber Security advisories.');
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus('error');
      setNewsletterMessage(
        err instanceof Error ? err.message : 'Unable to save subscription right now. Please try again.',
      );
    }
  };

  const mergedArticles = [...content.customArticles, ...INITIAL_ARTICLES];
  const featuredArticles = mergedArticles.filter((a) => !a.isResearchReport).slice(0, 3);
  const featuredReports = mergedArticles.filter((a) => a.isResearchReport).slice(0, 3);
  const previewNotes = loksewaNotes
    .filter((n) => n.published)
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3);

  return (
    <div className="bg-[#070B14] text-white overflow-x-hidden">
      {/* 1. Hero Section with Live Animated Cyber Network Canvas */}
      <section className="relative overflow-hidden mkg-grid-bg border-b border-white/10">
        <div className="absolute inset-0 pointer-events-none opacity-80">
          <CyberLiveCanvas />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#1677FF]/12 via-transparent to-[#070B14] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 flex flex-col justify-center space-y-6"
            >
              <p className="text-xs font-mono text-[#00D4FF] tracking-wide">
                {content.hero.kicker}
              </p>
              <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[3.75rem] leading-[1.06] tracking-tight text-white">
                {content.hero.heading}
              </h1>
              <p className="text-lg sm:text-xl font-medium text-slate-200 leading-snug max-w-2xl">
                {content.hero.subtitle}
              </p>
              <TypewriterSubtitle phrases={content.hero.rotatingPhrases} />
              <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
                {content.hero.description}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/tools')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  {content.hero.primaryCta}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/ai-assistant')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 bg-[#0B1426]/60 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  {content.hero.secondaryCta}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/loksewa-notes')}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#00D4FF] hover:text-white transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  {content.hero.tertiaryCta}
                </button>
              </div>
            </motion.div>

            {/* Top Founder Portrait Spotlight */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-5 flex flex-col justify-center"
            >
              <TiltCard className="max-w-md w-full mx-auto lg:ml-auto">
                <div className="mkg-surface-elevated rounded-2xl overflow-hidden flex flex-col">
                  <div className="aspect-[5/6] max-h-[430px] w-full overflow-hidden bg-[#0B1426]">
                    <img
                      src={founderPortrait}
                      alt="Megha Kumari Gupta, Founder of Megha Kumari Gupta Cyber Security"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="p-6 space-y-3 flex-1 flex flex-col justify-between border-t border-white/10">
                    <div>
                      <p className="text-xs font-mono text-[#00D4FF]">{content.hero.founderBadge}</p>
                      <h2 className="font-display text-2xl font-bold text-white mt-0.5">{content.cv.fullName}</h2>
                      <p className="text-sm text-slate-300 leading-relaxed mt-2">
                        {content.hero.founderBioShort}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                      <span className="text-xs font-mono text-slate-400">{content.hero.establishedLabel}</span>
                      <button
                        type="button"
                        onClick={() => onNavigate('/about')}
                        className="text-xs font-semibold text-[#00D4FF] hover:text-white inline-flex items-center gap-1"
                      >
                        Read Full Biography <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Platform Highlights Strip */}
      <motion.section {...sectionReveal} className="border-b border-white/10 bg-[#0B1426]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {content.stats.map((stat, idx) => (
              <div key={`${stat.label}-${idx}`}>
                <p className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${idx % 2 === 1 ? 'text-[#00D4FF]' : 'text-white'}`}>
                  {stat.value}
                </p>
                <p className="text-sm text-slate-300 mt-1">{stat.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{stat.sublabel}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 3. Live Interactive Security Workbench (Real Tests Right on Homepage) */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <QuickDefenseWidgets onNavigate={onNavigate} />
      </motion.section>

      {/* 4. Interactive Animated Digital Shield & 4-Layer Architecture */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="max-w-2xl mb-12 space-y-2">
          <p className="text-xs font-mono text-[#00D4FF]">01. Interactive Defense Architecture</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Four-Layer Digital Shield by MKG Cyber Security
          </h2>
          <p className="text-sm sm:text-base text-slate-300">
            Select any orbital defense node around the MKG Shield to inspect how our platform protects web applications,
            domains, cryptographic secrets, and infrastructure intelligence.
          </p>
        </div>
        <AnimatedCyberShield onNavigate={onNavigate} />
      </motion.section>

      {/* 5. Detailed About Megha Kumari Gupta & Digital Shield Visual */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-white/10 min-h-[320px]">
            <img
              src={heroShieldImg}
              alt="Megha Kumari Gupta Cyber Security digital shield architecture"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <p className="text-xs font-mono text-[#00D4FF]">{content.about.kicker}</p>
            <h2 className="font-display text-3xl font-bold">{content.about.heading}</h2>
            <p className="text-base text-slate-300 leading-relaxed">{content.about.paragraph1}</p>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{content.about.paragraph2}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
              <div className="p-4 rounded-xl bg-[#0B1426] border border-white/10">
                <p className="font-display text-sm font-semibold text-white">Verified Diagnostics</p>
                <p className="text-xs text-slate-400 mt-1">Real DNS, TLS, header, and RDAP checks with honest scope.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#0B1426] border border-white/10">
                <p className="font-display text-sm font-semibold text-white">Privacy First</p>
                <p className="text-xs text-slate-400 mt-1">Local password entropy & SHA-256 checks; zero key exposure.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#0B1426] border border-white/10">
                <p className="font-display text-sm font-semibold text-white">Nepal & Global Impact</p>
                <p className="text-xs text-slate-400 mt-1">Advancing regional banking, civic, and startup cyber readiness.</p>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 5b. Official Founder Curriculum Vitae & Qualifications */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <FounderCvSection compact />
      </motion.section>

      {/* 6. Comprehensive Enterprise Security Suite (Asymmetric Bento Grid) */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-mono text-[#00D4FF] mb-2">03. Complete Platform Suite</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Enterprise-Grade Tools for Every Defensive Workflow
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
          <TiltCard className="md:col-span-3">
            <div className="h-full mkg-surface-elevated rounded-2xl p-8 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <Globe className="w-6 h-6 text-[#00D4FF]" />
                <h3 className="font-display text-xl font-bold">Website Security Header &amp; TLS Inspector</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Evaluate HSTS, Content-Security-Policy, X-Frame-Options, Referrer-Policy, TLS certificate issuers, and
                  passive server fingerprints with SSRF protection.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/tools')}
                className="text-sm font-semibold text-[#00D4FF] hover:text-white inline-flex items-center gap-1.5 self-start"
              >
                Inspect Website Security <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </TiltCard>

          <TiltCard className="md:col-span-3">
            <div className="h-full mkg-surface-elevated rounded-2xl p-8 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <Network className="w-6 h-6 text-[#1677FF]" />
                <h3 className="font-display text-xl font-bold">DNS, SPF, DMARC &amp; RDAP Intelligence</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Inspect A, AAAA, MX, NS, and TXT records alongside SPF/DMARC anti-spoofing status, domain RDAP
                  registrations, and public IP network allocations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/tools')}
                className="text-sm font-semibold text-[#00D4FF] hover:text-white inline-flex items-center gap-1.5 self-start"
              >
                Open Network &amp; DNS Tools <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </TiltCard>

          <TiltCard className="md:col-span-2">
            <div className="h-full mkg-surface rounded-2xl p-7 space-y-3">
              <KeyRound className="w-5 h-5 text-[#00D4FF]" />
              <h3 className="font-display text-lg font-bold">Cryptographic Password &amp; Hash Lab</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Generate high-entropy credentials with WebCrypto CSPRNG and verify file/text SHA-256 digests locally.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/tools')}
                className="text-xs font-semibold text-[#00D4FF] hover:text-white inline-flex items-center gap-1"
              >
                Open Crypto Tools <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </TiltCard>

          <TiltCard className="md:col-span-2">
            <div className="h-full mkg-surface rounded-2xl p-7 space-y-3">
              <Shield className="w-5 h-5 text-[#1677FF]" />
              <h3 className="font-display text-lg font-bold">Risk Assessments &amp; PDF Export</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Complete personal or enterprise readiness audits and export clean MKG Cyber Security PDF reports.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/tools')}
                className="text-xs font-semibold text-[#00D4FF] hover:text-white inline-flex items-center gap-1"
              >
                Run Risk Audit <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </TiltCard>

          <TiltCard className="md:col-span-2">
            <div className="h-full mkg-surface rounded-2xl p-7 space-y-3">
              <Users className="w-5 h-5 text-[#8055FF]" />
              <h3 className="font-display text-lg font-bold">Security Dashboard &amp; Community</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Track saved browser diagnostic history alongside practitioner discussions and defensive advisories.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/security-dashboard')}
                className="text-xs font-semibold text-[#00D4FF] hover:text-white inline-flex items-center gap-1"
              >
                View Security Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </TiltCard>
        </div>
      </motion.section>

      {/* 6b. Interactive Cyber Defense Readiness Simulator */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="max-w-2xl mb-10 space-y-2">
          <p className="text-xs font-mono text-[#00D4FF]">Interactive Defense Simulator</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Model Your Security Control Coverage Live
          </h2>
          <p className="text-sm sm:text-base text-slate-300">
            Toggle essential controls below to watch your defensive posture update dynamically and export a branded PDF
            snapshot.
          </p>
        </div>
        <ReadinessSimulator />
      </motion.section>

      {/* 6c. Loksewa PDF Notes & Practice Quiz Preview */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono text-[#00D4FF]">Loksewa Preparation Hub</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Loksewa PDF Notes &amp; Practice Quiz
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Preview and download curated Computer Science, Cyber Security, GK, and Banking PDF notes—plus practice
              with interactive IT &amp; Cyber MCQs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/loksewa-notes')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs sm:text-sm font-semibold text-white whitespace-nowrap self-start sm:self-end"
          >
            <BookOpen className="w-4 h-4" />
            Open Loksewa Notes Hub
          </button>
        </div>

        {previewNotes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {previewNotes.map((note) => (
              <div key={note.id} className="mkg-surface rounded-2xl p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-mono text-[#00D4FF]">
                    {note.subject} · {note.level}
                  </p>
                  <h3 className="font-display text-lg font-bold text-white line-clamp-2">{note.title}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2">
                    {note.description || 'Published Loksewa preparation PDF note.'}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onNavigate('/loksewa-notes')}
                    className="text-xs font-semibold text-[#00D4FF] hover:text-white"
                  >
                    Preview &amp; Filter
                  </button>
                  <a
                    href={note.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#00D4FF]"
                  >
                    <Download className="w-3.5 h-3.5" /> Open PDF
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mkg-surface-elevated rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-white">
                Ready for Computer Operator, IT Officer &amp; Banking Prep
              </h3>
              <p className="text-sm text-slate-300">
                Downloadable PDF notes appear here as soon as they are published. Jump straight into the 10-question
                interactive IT &amp; Cyber Security MCQ Quiz now.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/loksewa-notes')}
              className="px-5 py-2.5 rounded-lg border border-[#00D4FF]/60 text-xs sm:text-sm font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/10 whitespace-nowrap"
            >
              Launch Practice Quiz
            </button>
          </div>
        )}
      </motion.section>

      {/* 7. Featured Security Tools & MKG Cyber AI */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 mkg-surface rounded-2xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-mono text-[#00D4FF]">04. Defensive Toolkit</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Practical Defensive Diagnostics Without Guesswork
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Every check reports real observations and clear remediation steps—never fabricated safety guarantees.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { icon: Lock, title: 'Password Entropy & Generator', desc: 'Client-side CSPRNG & entropy audit' },
                { icon: Globe, title: 'Website Header & TLS Check', desc: 'HSTS, CSP, X-Frame & cert validity' },
                { icon: Radar, title: 'DNS, SPF, DMARC & RDAP', desc: 'Email spoofing & domain record lookup' },
                { icon: FileText, title: 'PDF Risk Assessment Reports', desc: 'Download branded MKG PDF reports' },
              ].map((tool) => (
                <button
                  key={tool.title}
                  type="button"
                  onClick={() => onNavigate('/tools')}
                  className="text-left p-4 rounded-xl bg-[#070B14] border border-white/10 hover:border-[#1677FF]/60 transition-colors"
                >
                  <tool.icon className="w-4 h-4 text-[#00D4FF] mb-2" />
                  <p className="font-display text-sm font-semibold text-white">{tool.title}</p>
                  <p className="text-xs text-slate-400 mt-1">{tool.desc}</p>
                </button>
              ))}
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('/tools')}
                className="px-5 py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white transition-colors"
              >
                Open Security Tools Center
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 mkg-surface-elevated rounded-2xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#1677FF]/15 border border-[#1677FF]/40 flex items-center justify-center">
                <Bot className="w-5 h-5 text-[#00D4FF]" />
              </div>
              <p className="text-xs font-mono text-[#00D4FF]">05. AI Security Assistant</p>
              <h2 className="font-display text-2xl font-bold">Meet MKG CYBER AI</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Analyze suspicious emails, decode security headers, understand CVE advisories, and receive step-by-step
                defensive hardening guidance through our server-secured Gemini assistant.
              </p>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
                <span>Explains phishing warning signs & incident alerts clearly</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
                <span>Strictly defensive guidance with zero exposed keys</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
                <span>Instant interactive markdown answers with copy export</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => onNavigate('/ai-assistant')}
              className="w-full py-3 rounded-lg bg-white text-[#070B14] hover:bg-slate-200 text-sm font-semibold transition-colors"
            >
              Launch MKG Cyber AI
            </button>
          </div>
        </div>
      </motion.section>

      {/* 8. Threat Intelligence & Digital Resilience Section */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5 order-2 lg:order-1">
            <p className="text-xs font-mono text-[#00D4FF]">06. Threat Intelligence</p>
            <h2 className="font-display text-3xl font-bold">
              Real-Time Public Advisories With Verified Source Attribution
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Our Threat Intelligence Center ingests live data directly from the CISA Known Exploited Vulnerabilities
              Catalog and NIST National Vulnerability Database (NVD 2.0), distinguishing confirmed exploitation advisories
              from general vulnerability reporting.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-xl bg-[#0B1426] border border-white/10">
                <Activity className="w-4 h-4 text-[#00D4FF] mb-1.5" />
                <p className="font-display text-sm font-semibold">Ransomware Signal Filter</p>
                <p className="text-xs text-slate-400 mt-1">Isolate CVEs linked to active ransomware campaigns.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#0B1426] border border-white/10">
                <ShieldCheck className="w-4 h-4 text-[#1677FF] mb-1.5" />
                <p className="font-display text-sm font-semibold">CVSS Severity Analytics</p>
                <p className="text-xs text-slate-400 mt-1">Visual breakdown across Critical and High NVD flaws.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('/threat-intelligence')}
                className="px-5 py-2.5 rounded-lg border border-[#00D4FF]/50 text-sm font-semibold text-[#00D4FF] hover:bg-[#00D4FF]/10 transition-colors"
              >
                Open Threat Intelligence Center
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/security-dashboard')}
                className="px-5 py-2.5 rounded-lg border border-white/15 text-sm font-semibold text-white hover:bg-white/5 transition-colors"
              >
                Security Dashboard
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-white/10 min-h-[300px] order-1 lg:order-2">
            <img
              src={threatIntelImg}
              alt="Global defensive threat intelligence topology visualization"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </motion.section>

      {/* 9. Latest Cybersecurity News & Research Reports */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-mono text-[#00D4FF]">07. Latest Cybersecurity News</p>
                <h2 className="font-display text-2xl font-bold mt-1">Briefings & Tutorials</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/news')}
                className="text-sm text-[#00D4FF] hover:text-white"
              >
                All Articles
              </button>
            </div>
            <div className="divide-y divide-white/10 border-t border-b border-white/10">
              {featuredArticles.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => onNavigate('/news')}
                  className="w-full text-left py-5 hover:bg-white/[0.02] transition-colors block"
                >
                  <p className="text-xs text-slate-400">
                    {article.category} · {article.publishedDate} · {article.readingTime}
                  </p>
                  <h3 className="font-display text-base font-semibold text-white mt-1.5">{article.title}</h3>
                  <p className="text-sm text-slate-400 mt-1 line-clamp-2">{article.summary}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-mono text-[#00D4FF]">08. Research & Reports</p>
                <h2 className="font-display text-2xl font-bold mt-1">Technical Whitepapers</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/research')}
                className="text-sm text-[#00D4FF] hover:text-white"
              >
                All Research
              </button>
            </div>
            <div className="divide-y divide-white/10 border-t border-b border-white/10">
              {featuredReports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => onNavigate('/research')}
                  className="w-full text-left py-5 hover:bg-white/[0.02] transition-colors block"
                >
                  <p className="text-xs text-slate-400">
                    {report.category} · {report.authorName} · {report.readingTime}
                  </p>
                  <h3 className="font-display text-base font-semibold text-white mt-1.5">{report.title}</h3>
                  <p className="text-sm text-slate-400 mt-1 line-clamp-2">{report.summary}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      {/* 10. Frequently Asked Questions */}
      <motion.section {...sectionReveal} className="max-w-4xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="text-center mb-10">
          <p className="text-xs font-mono text-[#00D4FF] mb-2">09. Frequently Asked Questions</p>
          <h2 className="font-display text-3xl font-bold">Clarity on Security, Tools, and Governance</h2>
        </div>
        <div className="space-y-3">
          {content.faqs.map((item, idx) => (
            <div key={item.q} className="mkg-surface rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-display font-semibold text-sm sm:text-base"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                    openFaq === idx ? 'rotate-180 text-[#00D4FF]' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-white/5 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </motion.section>

      {/* 11. Security Advisories Newsletter & Direct Trust Desk CTA */}
      <motion.section {...sectionReveal} className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="mkg-surface-elevated rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl space-y-2">
            <p className="text-xs font-mono text-[#00D4FF]">{content.newsletter.kicker}</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              {content.newsletter.heading}
            </h2>
            <p className="text-sm text-slate-300">
              {content.newsletter.subtitle}
            </p>
          </div>
          <form onSubmit={handleNewsletter} noValidate className="w-full lg:w-auto lg:min-w-[400px] space-y-2">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                inputMode="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={content.newsletter.placeholder}
                required
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label="Email address for security newsletter"
                className="flex-1 px-4 py-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D4FF]"
              />
              <button
                type="submit"
                disabled={newsletterStatus === 'loading'}
                className="px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-60 text-sm font-semibold text-white whitespace-nowrap transition-colors"
              >
                {newsletterStatus === 'loading' ? 'Subscribing...' : content.newsletter.buttonLabel}
              </button>
            </div>
            {newsletterMessage && (
              <p
                className={`text-xs ${
                  newsletterStatus === 'success' ? 'text-[#00D4FF]' : 'text-rose-400'
                }`}
              >
                {newsletterMessage}
              </p>
            )}
          </form>
        </div>
      </motion.section>
    </div>
  );
};
