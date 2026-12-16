import React, { useState, useEffect } from 'react';
import { Menu, X, ChevronDown, Shield } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface LayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ currentPath, onNavigate, children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    setResourcesOpen(false);
  }, [currentPath]);

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  const navLinkClass = (path: string) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
      currentPath === path
        ? 'text-white border-[#00D4FF]'
        : 'text-slate-300 border-transparent hover:text-white hover:border-white/30'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#070B14] text-white">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070B14]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark with Megha Kumari Gupta image logo */}
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D4FF] rounded-lg"
            aria-label="Megha Kumari Gupta Cyber Security Home"
          >
            <BrandLogo variant="compact" />
          </a>

          {/* Zone 2: 5 concise single-line links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
            <a href="/tools" onClick={(e) => handleLink(e, '/tools')} className={navLinkClass('/tools')}>
              Security Tools
            </a>
            <a
              href="/threat-intelligence"
              onClick={(e) => handleLink(e, '/threat-intelligence')}
              className={navLinkClass('/threat-intelligence')}
            >
              Threat Intel
            </a>
            <a
              href="/ai-assistant"
              onClick={(e) => handleLink(e, '/ai-assistant')}
              className={navLinkClass('/ai-assistant')}
            >
              MKG Cyber AI
            </a>
            <a href="/about" onClick={(e) => handleLink(e, '/about')} className={navLinkClass('/about')}>
              About Founder
            </a>
            <div className="relative">
              <button
                type="button"
                onClick={() => setResourcesOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
                aria-expanded={resourcesOpen}
              >
                Resources
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${resourcesOpen ? 'rotate-180' : ''}`} />
              </button>
              {resourcesOpen && (
                <div className="absolute right-0 mt-3 w-64 mkg-surface-elevated rounded-xl p-2 shadow-2xl z-50">
                  {[
                    { label: 'Security Dashboard', path: '/security-dashboard' },
                    { label: 'Security News & Blog', path: '/news' },
                    { label: 'Research & Reports', path: '/research' },
                    { label: 'Community Forum', path: '/community' },
                    { label: 'Documentation', path: '/documentation' },
                    { label: 'Pricing Plans', path: '/pricing' },
                    { label: 'Contact & Support', path: '/contact' },
                    { label: 'Responsible Disclosure', path: '/responsible-disclosure' },
                  ].map((item) => (
                    <a
                      key={item.path}
                      href={item.path}
                      onClick={(e) => handleLink(e, item.path)}
                      className={`block px-3 py-2 rounded-lg text-sm transition-colors ${
                        currentPath === item.path
                          ? 'bg-[#1677FF]/20 text-[#00D4FF]'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/tools"
              onClick={(e) => handleLink(e, '/tools')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5" />
              Security Tools
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Full Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#0B1426] px-4 py-4 max-h-[80vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                { label: 'Home', path: '/' },
                { label: 'About Megha Kumari Gupta', path: '/about' },
                { label: 'Security Tools', path: '/tools' },
                { label: 'MKG Cyber AI', path: '/ai-assistant' },
                { label: 'Threat Intel', path: '/threat-intelligence' },
                { label: 'Security Dashboard', path: '/security-dashboard' },
                { label: 'Security News', path: '/news' },
                { label: 'Research & Reports', path: '/research' },
                { label: 'Community', path: '/community' },
                { label: 'Documentation', path: '/documentation' },
                { label: 'Pricing', path: '/pricing' },
                { label: 'Contact', path: '/contact' },
                { label: 'Help Center', path: '/help-center' },
                { label: 'FAQ', path: '/faq' },
                { label: 'Responsible Disclosure', path: '/responsible-disclosure' },
                { label: 'Privacy Policy', path: '/privacy-policy' },
              ].map((link) => (
                <a
                  key={link.path}
                  href={link.path}
                  onClick={(e) => handleLink(e, link.path)}
                  className={`px-3 py-2.5 rounded-lg font-medium ${
                    currentPath === link.path
                      ? 'bg-[#1677FF]/20 text-[#00D4FF]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Clean Minimal Footer (removed the Platform / Knowledge & Leadership / Trust & Support link lists) */}
      <footer className="border-t border-white/10 bg-[#050811] text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandLogo variant="horizontal" />
            <p className="text-xs text-[#00D4FF]">Intelligence. Protection. Digital Trust.</p>
          </div>
          <div className="text-xs text-slate-400 md:text-right">
            <p className="font-semibold text-white">MEGHA KUMARI GUPTA CYBER SECURITY</p>
            <p className="mt-1">© 2026 Megha Kumari Gupta Cyber Security. All Rights Reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
