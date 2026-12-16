import React, { useState, useEffect, Suspense, lazy } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';

// Lazy-load secondary pages for fast initial bundle loading
const ToolsPage = lazy(() => import('./pages/ToolsPage').then((m) => ({ default: m.ToolsPage })));
const AiAssistantPage = lazy(() =>
  import('./pages/AiAssistantPage').then((m) => ({ default: m.AiAssistantPage })),
);
const ThreatIntelPage = lazy(() =>
  import('./pages/ThreatIntelPage').then((m) => ({ default: m.ThreatIntelPage })),
);
const NewsResearchPage = lazy(() =>
  import('./pages/NewsResearchPage').then((m) => ({ default: m.NewsResearchPage })),
);
const CommunityPage = lazy(() =>
  import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage })),
);
const AboutPage = lazy(() =>
  import('./pages/StaticAndSupportPages').then((m) => ({ default: m.AboutPage })),
);
const PricingPage = lazy(() =>
  import('./pages/StaticAndSupportPages').then((m) => ({ default: m.PricingPage })),
);
const ContactAndDisclosurePage = lazy(() =>
  import('./pages/StaticAndSupportPages').then((m) => ({ default: m.ContactAndDisclosurePage })),
);
const DocumentationPage = lazy(() =>
  import('./pages/StaticAndSupportPages').then((m) => ({ default: m.DocumentationPage })),
);
const HelpAndFaqPage = lazy(() =>
  import('./pages/StaticAndSupportPages').then((m) => ({ default: m.HelpAndFaqPage })),
);
const LegalPage = lazy(() =>
  import('./pages/StaticAndSupportPages').then((m) => ({ default: m.LegalPage })),
);

const ROUTE_SEO: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Megha Kumari Gupta Cyber Security – Intelligence. Protection. Digital Trust.',
    description:
      'Discover defensive cybersecurity tools, live threat intelligence, security research, and MKG Cyber AI led by Megha Kumari Gupta.',
  },
  '/about': {
    title: 'About Megha Kumari Gupta | Megha Kumari Gupta Cyber Security',
    description: 'Learn about founder Megha Kumari Gupta and the mission of MKG Cyber Security.',
  },
  '/tools': {
    title: 'Security Tools Center | Megha Kumari Gupta Cyber Security',
    description: 'Defensive password, HTTP header, TLS, DNS, RDAP, phishing, and SHA-256 diagnostics.',
  },
  '/ai-assistant': {
    title: 'MKG Cyber AI Assistant | Megha Kumari Gupta Cyber Security',
    description: 'Server-secured defensive cybersecurity AI guidance powered by MKG Cyber Security.',
  },
  '/news': {
    title: 'Security News & Blog | Megha Kumari Gupta Cyber Security',
    description: 'Latest cybersecurity briefings, regional security updates, and defensive tutorials.',
  },
  '/research': {
    title: 'Research & Reports | Megha Kumari Gupta Cyber Security',
    description: 'Technical cybersecurity whitepapers and vulnerability research reports.',
  },
  '/threat-intelligence': {
    title: 'Threat Intelligence Center | Megha Kumari Gupta Cyber Security',
    description: 'Live CISA KEV and NIST NVD vulnerability advisories with verified attribution.',
  },
  '/security-dashboard': {
    title: 'Security Dashboard | Megha Kumari Gupta Cyber Security',
    description: 'Unified personal security posture, assessment history, and threat feeds.',
  },
  '/community': {
    title: 'Community Forum | Megha Kumari Gupta Cyber Security',
    description: 'Discuss defensive cybersecurity engineering with practitioners and security researchers.',
  },
  '/documentation': {
    title: 'Documentation | Megha Kumari Gupta Cyber Security',
    description: 'Methodology, authorized testing rules, and platform guides for MKG Cyber Security.',
  },
  '/pricing': {
    title: 'Pricing Plans | Megha Kumari Gupta Cyber Security',
    description: 'Compare Free, Pro, and Business plans for Megha Kumari Gupta Cyber Security.',
  },
  '/contact': {
    title: 'Contact & Support | Megha Kumari Gupta Cyber Security',
    description: 'Reach MKG Cyber Security for technical support, advisories, or enterprise onboarding.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Megha Kumari Gupta Cyber Security',
    description: 'Data protection and privacy minimization commitments at MKG Cyber Security.',
  },
  '/terms': {
    title: 'Terms & Conditions | Megha Kumari Gupta Cyber Security',
    description: 'Authorized defensive use terms for Megha Kumari Gupta Cyber Security.',
  },
  '/responsible-disclosure': {
    title: 'Responsible Disclosure | Megha Kumari Gupta Cyber Security',
    description: 'Submit coordinated vulnerability reports responsibly to MKG Cyber Security.',
  },
  '/help-center': {
    title: 'Help Center | Megha Kumari Gupta Cyber Security',
    description: 'Guides and support answers for MKG Cyber Security.',
  },
  '/faq': {
    title: 'FAQ | Megha Kumari Gupta Cyber Security',
    description: 'Frequently asked questions about Megha Kumari Gupta Cyber Security.',
  },
};

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    const raw = window.location.pathname || '/';
    return ROUTE_SEO[raw] ? raw : '/';
  });

  useEffect(() => {
    const onPopState = () => {
      const next = window.location.pathname || '/';
      setCurrentPath(ROUTE_SEO[next] ? next : '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const seo = ROUTE_SEO[currentPath] || ROUTE_SEO['/'];
    document.title = seo.title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', seo.description);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentPath]);

  const navigate = (path: string) => {
    const clean = ROUTE_SEO[path] ? path : '/';
    if (clean !== currentPath) {
      window.history.pushState({}, '', clean);
      setCurrentPath(clean);
    }
  };

  const renderRoute = () => {
    switch (currentPath) {
      case '/':
        return <HomePage onNavigate={navigate} />;
      case '/about':
        return <AboutPage onNavigate={navigate} />;
      case '/tools':
        return <ToolsPage />;
      case '/ai-assistant':
        return <AiAssistantPage />;
      case '/news':
        return <NewsResearchPage mode="news" />;
      case '/research':
        return <NewsResearchPage mode="research" />;
      case '/threat-intelligence':
        return <ThreatIntelPage mode="intel" onNavigate={navigate} />;
      case '/security-dashboard':
        return <ThreatIntelPage mode="security-dashboard" onNavigate={navigate} />;
      case '/community':
        return <CommunityPage />;
      case '/documentation':
        return <DocumentationPage onNavigate={navigate} />;
      case '/pricing':
        return <PricingPage onNavigate={navigate} />;
      case '/contact':
        return <ContactAndDisclosurePage defaultType="contact" />;
      case '/responsible-disclosure':
        return <ContactAndDisclosurePage defaultType="disclosure" />;
      case '/privacy-policy':
        return <LegalPage mode="privacy" />;
      case '/terms':
        return <LegalPage mode="terms" />;
      case '/help-center':
        return <HelpAndFaqPage mode="help" onNavigate={navigate} />;
      case '/faq':
        return <HelpAndFaqPage mode="faq" onNavigate={navigate} />;
      default:
        return <HomePage onNavigate={navigate} />;
    }
  };

  return (
    <ErrorBoundary>
      <Layout currentPath={currentPath} onNavigate={navigate}>
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 py-16 text-sm text-slate-400">
              Loading Megha Kumari Gupta Cyber Security...
            </div>
          }
        >
          {renderRoute()}
        </Suspense>
      </Layout>
    </ErrorBoundary>
  );
}
