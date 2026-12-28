import React, { useState } from 'react';
import { ShieldCheck, BookOpen, HelpCircle, Check, Lock, Radar, Bot } from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isValidEmail, makeSafeId, sanitizeText, VALIDATION_LIMITS } from '../lib/validation';
import { useSiteContent } from '../context/SiteContentContext';
import founderPortrait from '../assets/images/megha_kumari_gupta_portrait.jpg';
import { FounderCvSection } from '../components/FounderCvSection';

interface StaticPageProps {
  onNavigate: (path: string) => void;
}

export const AboutPage: React.FC<StaticPageProps> = ({ onNavigate }) => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-16">
    {/* Top Founder Portrait & Introduction */}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-5">
        <div className="mkg-surface-elevated rounded-2xl overflow-hidden max-w-md mx-auto lg:mx-0">
          <div className="aspect-[5/6] w-full overflow-hidden bg-[#0B1426]">
            <img
              src={founderPortrait}
              alt="Megha Kumari Gupta, Founder of Megha Kumari Gupta Cyber Security"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div className="p-6 space-y-1">
            <h2 className="font-display text-2xl font-bold text-white">Megha Kumari Gupta</h2>
            <p className="text-xs font-mono text-[#00D4FF]">
              Founder & Principal Security Architect · MKG Cyber Security
            </p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-6">
        <p className="text-xs font-mono text-[#00D4FF]">About Megha Kumari Gupta Cyber Security</p>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
          Intelligence. Protection. Digital Trust.
        </h1>
        <p className="text-base text-slate-200 leading-relaxed">
          <strong className="text-white">Megha Kumari Gupta Cyber Security (MKG Cyber Security)</strong> is a modern
          cybersecurity technology, defensive diagnostics, and threat intelligence platform founded by{' '}
          <strong className="text-white">Megha Kumari Gupta</strong>.
        </p>
        <p className="text-base text-slate-300 leading-relaxed">
          Driven by the conviction that digital safety should be transparent, ethical, and accessible, Megha Kumari Gupta
          established MKG Cyber Security to bridge the gap between complex enterprise security engineering and everyday
          digital resilience for individuals, developers, financial teams, and growing institutions across Nepal and
          around the world.
        </p>
        <p className="text-base text-slate-300 leading-relaxed">
          Every capability on this platform follows strict defensive-only principles: real HTTP security header auditing,
          TLS certificate verification, DNS/SPF/DMARC inspection, local cryptographic hashing and password entropy
          calculation, live CISA and NIST vulnerability tracking, and server-secured AI security guidance.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="mkg-surface rounded-xl p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#00D4FF]" />
            <h3 className="font-display text-base font-semibold">Defensive Architecture</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Practical web, email, and network hardening tools engineered with strict SSRF protection and honest scope
              reporting.
            </p>
          </div>
          <div className="mkg-surface rounded-xl p-5 space-y-2">
            <Radar className="w-5 h-5 text-[#1677FF]" />
            <h3 className="font-display text-base font-semibold">Threat Intelligence & Research</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Direct integration with CISA KEV and NIST NVD alongside regional Nepal cybersecurity resilience briefings.
            </p>
          </div>
          <div className="mkg-surface rounded-xl p-5 space-y-2">
            <Bot className="w-5 h-5 text-[#8055FF]" />
            <h3 className="font-display text-base font-semibold">Ethical AI Assistance</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              MKG Cyber AI helps users decode phishing lures, security headers, and CVE alerts without exposing keys.
            </p>
          </div>
          <div className="mkg-surface rounded-xl p-5 space-y-2">
            <Lock className="w-5 h-5 text-[#00D4FF]" />
            <h3 className="font-display text-base font-semibold">Privacy & Digital Trust</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Client-side password and SHA-256 verification ensuring sensitive inputs never leave your browser.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('/tools')}
            className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-sm font-semibold text-white"
          >
            Explore Security Tools
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="px-5 py-2.5 rounded-lg border border-white/15 text-sm font-semibold text-white"
          >
            Contact Megha Kumari Gupta Cyber Security
          </button>
        </div>
      </div>
    </div>

    <div className="pt-8 border-t border-white/10">
      <FounderCvSection />
    </div>
  </div>
);

export const PricingPage: React.FC<StaticPageProps> = ({ onNavigate }) => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-12">
    <div className="max-w-2xl space-y-3">
      <p className="text-xs font-mono text-[#00D4FF]">Transparent Access Tiers</p>
      <h1 className="font-display text-4xl font-bold">Pricing Plans</h1>
      <p className="text-base text-slate-300">
        Access essential defensive diagnostics immediately for free, or contact us to provision Pro and Business
        organizational security governance.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {[
        {
          name: 'Free Plan',
          audience: 'For individuals & developers',
          price: '$0 / month',
          features: [
            'Full Password, DNS, Header, RDAP, URL & SHA-256 tools',
            'Interactive Personal & Business Risk Assessments',
            'MKG Cyber AI defensive Q&A guidance',
            'Live CISA KEV & NIST NVD Threat Intelligence feeds',
          ],
          cta: 'Open Security Tools',
          action: () => onNavigate('/tools'),
        },
        {
          name: 'Pro Plan',
          audience: 'For security practitioners & engineers',
          price: '$29 / month',
          featured: true,
          features: [
            'Priority diagnostic throughput & expanded API checks',
            'Unlimited branded PDF security assessment exports',
            'Extended MKG Cyber AI advisory sessions',
            'Direct technical support desk priority',
          ],
          cta: 'Request Pro Activation',
          action: () => onNavigate('/contact'),
        },
        {
          name: 'Business Plan',
          audience: 'For organizations & security teams',
          price: '$99 / month',
          features: [
            'Centralized team security posture & advisory briefings',
            'Organization-wide defensive risk assessments',
            'Custom domain & email authentication monitoring guidance',
            'Dedicated support tickets & responsible disclosure coordination',
          ],
          cta: 'Contact Sales & Onboarding',
          action: () => onNavigate('/contact'),
        },
      ].map((plan) => (
        <div
          key={plan.name}
          className={`rounded-2xl p-8 flex flex-col justify-between space-y-6 ${
            plan.featured ? 'mkg-surface-elevated border-[#1677FF]/60' : 'mkg-surface'
          }`}
        >
          <div className="space-y-4">
            <div>
              <p className="text-xs text-[#00D4FF]">{plan.audience}</p>
              <h2 className="font-display text-2xl font-bold mt-1">{plan.name}</h2>
              <p className="font-mono text-2xl font-bold text-white mt-3 tabular-nums">{plan.price}</p>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-300 pt-2 border-t border-white/10">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={plan.action}
            className={`w-full py-3 rounded-lg text-sm font-semibold transition-colors ${
              plan.featured
                ? 'bg-[#1677FF] hover:bg-[#1677FF]/90 text-white'
                : 'border border-white/15 hover:border-[#00D4FF]/50 text-white'
            }`}
          >
            {plan.cta}
          </button>
        </div>
      ))}
    </div>
    <p className="text-xs text-slate-400">
      Note: Paid Pro and Business plans are provisioned through verified organization invoicing—this platform never
      simulates card charges. Use Contact to request team onboarding.
    </p>
  </div>
);

export const ContactAndDisclosurePage: React.FC<{ defaultType?: 'contact' | 'disclosure' }> = ({
  defaultType = 'contact',
}) => {
  const [type, setType] = useState<'contact' | 'support' | 'disclosure' | 'feedback'>(defaultType);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [severity, setSeverity] = useState<'General' | 'Low' | 'Medium' | 'High' | 'Critical'>(
    defaultType === 'disclosure' ? 'Medium' : 'General',
  );
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setStatus('error');
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setStatus('submitting');
    setErrorMsg('');
    try {
      await setDoc(doc(db, 'support_tickets', makeSafeId('tkt')), {
        type,
        name: sanitizeText(name, VALIDATION_LIMITS.DISPLAY_NAME_MAX),
        email: sanitizeText(email, VALIDATION_LIMITS.EMAIL_MAX),
        subject: sanitizeText(subject, VALIDATION_LIMITS.SUBJECT_MAX),
        message: sanitizeText(message, VALIDATION_LIMITS.MESSAGE_MAX),
        severity,
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setStatus('sent');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit request.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="space-y-3">
        <p className="text-xs font-mono text-[#00D4FF]">Megha Kumari Gupta Cyber Security Trust Desk</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold">
          {type === 'disclosure' ? 'Responsible Vulnerability Disclosure' : 'Contact & Support Desk'}
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          {type === 'disclosure'
            ? 'Report potential security vulnerabilities responsibly. Never perform destructive testing, access private user data, or disrupt service availability.'
            : 'Reach out for support tickets, Pro/Business onboarding, advisory inquiries, or platform feedback.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mkg-surface rounded-2xl p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Submission Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            >
              <option value="contact">General Contact</option>
              <option value="support">Technical Support Ticket</option>
              <option value="disclosure">Responsible Disclosure</option>
              <option value="feedback">Platform Feedback</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Severity / Priority</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as typeof severity)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            >
              <option value="General">General</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1.5">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            minLength={3}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1.5">Details</label>
          <textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            minLength={10}
            placeholder="Include reproduction steps, affected endpoint, or support details..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white"
          />
        </div>

        {status === 'sent' && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
            Submitted securely to Megha Kumari Gupta Cyber Security. Our team will review and respond promptly.
          </div>
        )}
        {status === 'error' && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={status === 'submitting'}
          className="px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white"
        >
          {status === 'submitting' ? 'Submitting...' : 'Submit Securely'}
        </button>
      </form>
    </div>
  );
};

export const DocumentationPage: React.FC<StaticPageProps> = ({ onNavigate }) => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-10">
    <div className="space-y-3">
      <p className="text-xs font-mono text-[#00D4FF]">Platform Guides & Defensive Standards</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold">Documentation</h1>
      <p className="text-base text-slate-300">
        Reference documentation for MKG Cyber Security Tools, Threat Intelligence attribution, PDF reporting, and
        authorized testing rules.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {[
        {
          icon: ShieldCheck,
          title: 'Defensive Header & TLS Methodology',
          body: 'Our Website Inspector performs passive HTTP GET and TLS handshakes against public hostnames. Private IPs (RFC 1918, loopback, link-local) are blocked server-side.',
          link: '/tools',
          cta: 'Open Website Inspector',
        },
        {
          icon: BookOpen,
          title: 'Threat Intelligence Attribution',
          body: 'Threat Intelligence distinguishes actively exploited CISA Known Exploited Vulnerabilities from general NIST NVD 2.0 disclosures with direct source links.',
          link: '/threat-intelligence',
          cta: 'Open Threat Intelligence',
        },
        {
          icon: Lock,
          title: 'Browser-Local Privacy Controls',
          body: 'Password entropy checking, secure password generation, and SHA-256 verification execute locally in browser cryptography APIs without transmitting inputs.',
          link: '/privacy-policy',
          cta: 'Read Privacy Policy',
        },
        {
          icon: HelpCircle,
          title: 'Responsible Disclosure Scope',
          body: 'Security researchers may report issues via our Responsible Disclosure form. Do not test third-party domains or exfiltrate sensitive records.',
          link: '/responsible-disclosure',
          cta: 'Submit Disclosure',
        },
      ].map((docItem) => (
        <div key={docItem.title} className="mkg-surface rounded-2xl p-6 space-y-3">
          <docItem.icon className="w-5 h-5 text-[#00D4FF]" />
          <h2 className="font-display text-lg font-bold">{docItem.title}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">{docItem.body}</p>
          <button
            type="button"
            onClick={() => onNavigate(docItem.link)}
            className="text-xs font-semibold text-[#00D4FF] hover:underline"
          >
            {docItem.cta}
          </button>
        </div>
      ))}
    </div>
  </div>
);

export const HelpAndFaqPage: React.FC<{ mode: 'help' | 'faq'; onNavigate: (path: string) => void }> = ({
  mode,
  onNavigate,
}) => {
  const { content } = useSiteContent();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="space-y-3">
        <p className="text-xs font-mono text-[#00D4FF]">Support & Guidance</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold">
          {mode === 'help' ? 'MKG Help Center' : 'Frequently Asked Questions'}
        </h1>
        <p className="text-base text-slate-300">
          Answers on defensive tools, MKG Cyber AI, Loksewa notes, PDF reports, and threat intelligence.
        </p>
      </div>

      <div className="space-y-4">
        {content.faqs.map((item) => (
          <div key={item.q} className="mkg-surface rounded-2xl p-6 space-y-2">
            <h2 className="font-display text-lg font-bold text-white">{item.q}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>

    <div className="mkg-surface-elevated rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="font-display font-bold">Need direct assistance?</p>
        <p className="text-xs text-slate-400">Open a support ticket with the MKG Cyber Security team.</p>
      </div>
      <button
        type="button"
        onClick={() => onNavigate('/contact')}
        className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-xs font-semibold text-white"
      >
        Open Support Ticket
      </button>
    </div>
    </div>
  );
};

export const LegalPage: React.FC<{ mode: 'privacy' | 'terms' }> = ({ mode }) => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-6">
    <p className="text-xs font-mono text-[#00D4FF]">Megha Kumari Gupta Cyber Security Governance</p>
    <h1 className="font-display text-3xl sm:text-4xl font-bold">
      {mode === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
    </h1>
    <div className="mkg-surface rounded-2xl p-8 space-y-4 text-sm text-slate-300 leading-relaxed">
      {mode === 'privacy' ? (
        <>
          <p>
            Megha Kumari Gupta Cyber Security respects user privacy and implements data minimization across all
            services. Password entropy checks and SHA-256 hashing run locally in your browser without transmitting
            cleartext secrets.
          </p>
          <p>
            Server-side diagnostic requests (Website Header Inspector, DNS Lookup, RDAP, and MKG Cyber AI) are
            rate-limited and never expose API credentials in client code.
          </p>
        </>
      ) : (
        <>
          <p>
            By accessing Megha Kumari Gupta Cyber Security, you agree to use all diagnostic tools and defensive
            materials strictly for lawful and authorized purposes.
          </p>
          <p>
            You must only inspect websites, domains, or IP addresses that you own or have explicit permission to
            evaluate. Automated scanning, unauthorized exploitation, or malicious activity is strictly prohibited.
          </p>
          <p>
            Security assessments and passive header inspections reflect point-in-time observations and do not constitute
            a formal compliance audit or warranty against cyber incidents.
          </p>
        </>
      )}
    </div>
  </div>
);
