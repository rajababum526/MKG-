import React, { useState, useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { SiteContentProvider } from './context/SiteContentContext';
import { HomePage } from './pages/HomePage';
import { ToolsPage } from './pages/ToolsPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { ThreatIntelPage } from './pages/ThreatIntelPage';
import { NewsResearchPage } from './pages/NewsResearchPage';
import { CommunityPage } from './pages/CommunityPage';
import {
  AboutPage,
  PricingPage,
  ContactAndDisclosurePage,
  DocumentationPage,
  HelpAndFaqPage,
  LegalPage,
} from './pages/StaticAndSupportPages';
import { LoksewaNotesPage } from './pages/LoksewaNotesPage';
import { AdminPanelPage } from './pages/AdminPanelPage';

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
  '/loksewa-notes': {
    title: 'Loksewa PDF Notes & Practice Quiz | Megha Kumari Gupta Cyber Security',
    description: 'Browse, preview, and download Loksewa IT, Computer, and Cyber Security PDF notes and practice MCQs.',
  },
  '/admin': {
    title: 'Admin Command Center | Megha Kumari Gupta Cyber Security',
    description: 'Manage site content, FAQs, Founder CV details, articles, and Loksewa PDF notes.',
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
      case '/loksewa-notes':
        return <LoksewaNotesPage />;
      case '/admin':
        return <AdminPanelPage onNavigate={navigate} />;
      default:
        return <HomePage onNavigate={navigate} />;
    }
  };

  return (
    <ErrorBoundary>
      <SiteContentProvider>
        <Layout currentPath={currentPath} onNavigate={navigate}>
          {renderRoute()}
        </Layout>
      </SiteContentProvider>
    </ErrorBoundary>
  );
}
