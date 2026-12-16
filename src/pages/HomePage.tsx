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
} from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isValidEmail, makeSafeId, sanitizeText } from '../lib/validation';
import { INITIAL_ARTICLES, FAQ_ITEMS } from '../data/catalog';
import founderPortrait from '../assets/images/megha_kumari_gupta_portrait.jpg';
import heroShieldImg from '../assets/images/mkg_hero_shield_1797401147542.jpg';
import threatIntelImg from '../assets/images/mkg_threat_intel_1797401149166.jpg';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newsletterEmail)) {
      setNewsletterStatus('error');
      setNewsletterMessage('Please enter a valid email address.');
      return;
    }
    setNewsletterStatus('loading');
    try {
      const id = makeSafeId('sub');
      await setDoc(doc(db, 'newsletter_subscribers', id), {
        email: sanitizeText(newsletterEmail.toLowerCase(), 160),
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

  const featuredArticles = INITIAL_ARTICLES.filter((a) => !a.isResearchReport).slice(0, 3);
  const featuredReports = INITIAL_ARTICLES.filter((a) => a.isResearchReport).slice(0, 3);

  return (
    <div className="bg-[#070B14] text-white">
      {/* Top Hero & Founder Spotlight */}
      <section className="relative overflow-hidden mkg-grid-bg border-b border-white/10">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1677FF]/10 via-transparent to-[#070B14] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 flex flex-col justify-center space-y-6"
            >
              <p className="text-xs font-mono text-[#00D4FF] tracking-wide">
                Megha Kumari Gupta Cyber Security · Intelligence. Protection. Digital Trust.
              </p>
              <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] tracking-tight text-white">
                SECURE YOUR DIGITAL WORLD.
              </h1>
              <p className="text-lg sm:text-xl font-medium text-slate-200 leading-snug">
                Advanced Cybersecurity. Intelligent Protection. A Safer Digital Future.
              </p>
              <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
                Led by <strong className="text-white">Megha Kumari Gupta</strong>, MKG Cyber Security delivers
                transparent defensive security diagnostics, live public threat intelligence, AI-assisted incident
                guidance, and practical digital trust engineering for individuals and organizations.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/tools')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  Explore Security Tools
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/ai-assistant')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  Ask MKG Cyber AI
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#00D4FF] hover:text-white transition-colors whitespace-nowrap"
                >
                  About Megha Kumari Gupta
                </button>
              </div>
            </motion.div>

            {/* Top Founder & Digital Shield Spotlight */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-5 flex flex-col justify-center"
            >
              <div className="mkg-surface-elevated rounded-2xl overflow-hidden max-w-md w-full mx-auto lg:ml-auto flex flex-col">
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
                    <p className="text-xs font-mono text-[#00D4FF]">Founder & Principal Security Architect</p>
                    <h2 className="font-display text-2xl font-bold text-white mt-0.5">Megha Kumari Gupta</h2>
                    <p className="text-sm text-slate-300 leading-relaxed mt-2">
                      Dedicated to building accessible, evidence-based cybersecurity resilience—helping enterprises,
                      developers, and citizens across Nepal and globally defend against phishing, misconfigurations, and
                      emerging digital threats.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                    <span className="text-xs font-mono text-slate-400">MKG Cyber Security · Est. 2026</span>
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
            </motion.div>
          </div>
        </div>
      </section>

      {/* A. Platform Overview */}
      <section className="border-b border-white/10 bg-[#0B1426]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">20+</p>
              <p className="text-sm text-slate-300 mt-1">Defensive Diagnostic Tools</p>
              <p className="text-xs text-slate-500 mt-0.5">Browser & Server Verified</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00D4FF] tabular-nums">CISA + NVD</p>
              <p className="text-sm text-slate-300 mt-1">Live Threat Intelligence</p>
              <p className="text-xs text-slate-500 mt-0.5">Public Advisory Feeds</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">PDF</p>
              <p className="text-sm text-slate-300 mt-1">Security Risk Reports</p>
              <p className="text-xs text-slate-500 mt-0.5">Instant Branded Exports</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#00D4FF] tabular-nums">24/7</p>
              <p className="text-sm text-slate-300 mt-1">MKG Cyber AI Guidance</p>
              <p className="text-xs text-slate-500 mt-0.5">Server-Secured Gemini API</p>
            </div>
          </div>
        </div>
      </section>

      {/* B. Detailed About Megha Kumari Gupta & Security Architecture */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-white/10 min-h-[300px]">
            <img
              src={heroShieldImg}
              alt="Megha Kumari Gupta Cyber Security digital shield architecture"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <p className="text-xs font-mono text-[#00D4FF]">01. About Megha Kumari Gupta Cyber Security</p>
            <h2 className="font-display text-3xl font-bold">
              Intelligence. Protection. Digital Trust.
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              <strong className="text-white">Megha Kumari Gupta Cyber Security (MKG Cyber Security)</strong> was
              established by <strong className="text-white">Megha Kumari Gupta</strong> with a clear mandate: make
              reliable cybersecurity intelligence, web posture diagnostics, and defensive protection accessible to every
              builder, business, and citizen.
            </p>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Rather than relying on opaque scores or exaggerated claims, our platform centers on verifiable HTTP
              header inspections, TLS certificate checks, DNS/SPF/DMARC email authentication verification, cryptographic
              hashing, phishing awareness analysis, and authoritative vulnerability advisories.
            </p>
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
      </section>

      {/* C. Security Solutions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-mono text-[#00D4FF] mb-2">02. Security Solutions</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Defense Built for Individuals, Developers, and Enterprises
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="mkg-surface rounded-2xl p-7 space-y-4">
            <ShieldCheck className="w-6 h-6 text-[#00D4FF]" />
            <h3 className="font-display text-xl font-semibold">Web & Network Posture</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Audit HTTP security headers, TLS certificates, SPF/DMARC DNS records, and public RDAP allocations on
              authorized web assets.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/tools')}
              className="text-sm font-medium text-[#00D4FF] hover:text-white inline-flex items-center gap-1.5"
            >
              Inspect Web Security <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mkg-surface rounded-2xl p-7 space-y-4">
            <Shield className="w-6 h-6 text-[#1677FF]" />
            <h3 className="font-display text-xl font-semibold">Risk Assessments & PDF Reports</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Complete guided personal or organizational security readiness checks and export branded MKG Cyber Security
              PDF reports immediately.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/tools')}
              className="text-sm font-medium text-[#00D4FF] hover:text-white inline-flex items-center gap-1.5"
            >
              Run Security Assessment <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mkg-surface rounded-2xl p-7 space-y-4">
            <Radar className="w-6 h-6 text-[#8055FF]" />
            <h3 className="font-display text-xl font-semibold">Verified Threat Advisories</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Track actively exploited vulnerabilities from CISA KEV and NIST NVD 2.0 alongside regional security
              guidance for Nepal and global teams.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/threat-intelligence')}
              className="text-sm font-medium text-[#00D4FF] hover:text-white inline-flex items-center gap-1.5"
            >
              View Live Advisories <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* D. Featured Security Tools & E. AI Security Assistant */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 mkg-surface rounded-2xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-mono text-[#00D4FF]">03. Featured Security Tools</p>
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
              <p className="text-xs font-mono text-[#00D4FF]">04. AI Security Assistant</p>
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
      </section>

      {/* F. Threat Intelligence */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5 order-2 lg:order-1">
            <p className="text-xs font-mono text-[#00D4FF]">05. Threat Intelligence</p>
            <h2 className="font-display text-3xl font-bold">
              Real-Time Public Advisories With Verified Source Attribution
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Our Threat Intelligence Center ingests live data directly from the CISA Known Exploited Vulnerabilities
              Catalog and NIST National Vulnerability Database (NVD 2.0), distinguishing confirmed exploitation advisories
              from general vulnerability reporting.
            </p>
            <div className="flex flex-wrap gap-3">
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
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-white/10 min-h-[280px] order-1 lg:order-2">
            <img
              src={threatIntelImg}
              alt="Global defensive threat intelligence topology visualization"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* G. Latest Cybersecurity News & H. Research and Reports */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-mono text-[#00D4FF]">06. Latest Cybersecurity News</p>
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
                <p className="text-xs font-mono text-[#00D4FF]">07. Research & Reports</p>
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
      </section>

      {/* I. Frequently Asked Questions */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-20 border-b border-white/10">
        <div className="text-center mb-10">
          <p className="text-xs font-mono text-[#00D4FF] mb-2">08. Frequently Asked Questions</p>
          <h2 className="font-display text-3xl font-bold">Clarity on Security, Tools, and Governance</h2>
        </div>
        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => (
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
      </section>

      {/* J. Newsletter Subscription */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="mkg-surface-elevated rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl space-y-2">
            <p className="text-xs font-mono text-[#00D4FF]">09. Security Advisories Newsletter</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Receive Defensive Briefings from MKG Cyber Security
            </h2>
            <p className="text-sm text-slate-300">
              Monthly vulnerability roundups, phishing awareness updates, and defensive architecture briefs.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="w-full lg:w-auto lg:min-w-[400px] space-y-2">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@organization.com"
                required
                aria-label="Email address for security newsletter"
                className="flex-1 px-4 py-3 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D4FF]"
              />
              <button
                type="submit"
                disabled={newsletterStatus === 'loading'}
                className="px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 disabled:opacity-60 text-sm font-semibold text-white whitespace-nowrap transition-colors"
              >
                {newsletterStatus === 'loading' ? 'Subscribing...' : 'Subscribe'}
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
      </section>
    </div>
  );
};
