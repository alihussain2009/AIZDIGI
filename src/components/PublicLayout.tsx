import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

interface PublicLayoutProps {
  activeView: string;
  onNavigate: (view: string, extra?: any) => void;
  onStartOnboarding: () => void;
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  activeView,
  onNavigate,
  onStartOnboarding,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { view: 'services', label: 'Services' },
    { view: 'pricing', label: 'Pricing' },
    { view: 'master-plan-public', label: 'Master Plan' },
    { view: 'for-professionals', label: 'For professionals' },
  ];

  return (
    <div className="min-h-screen bg-surface text-bodytext flex flex-col font-sans">
      {/* Public Sticky Header */}
      <header
        className={`sticky top-0 z-50 text-white transition-all duration-200 ${
          isScrolled
            ? 'bg-brand-dark/95 backdrop-blur-md border-b border-white/15 shadow-elevated'
            : 'bg-brand-dark border-b border-white/10'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex items-center gap-2.5 text-left group transition-transform duration-150 active:scale-[0.98]"
            aria-label="AIZDIGI Home"
          >
            <img
              src="/logo.jpg"
              alt="AIZDIGI"
              className="h-8 w-auto object-contain rounded"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <span className="text-lg font-bold tracking-tight text-white group-hover:text-blue-300 transition-colors">
              AIZDIGI
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-white/75">
            {navLinks.map((item) => {
              const isActive =
                activeView === item.view ||
                (item.view === 'services' && activeView === 'service-detail');
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  className={`relative py-1.5 transition-colors duration-200 ${
                    isActive ? 'text-white font-semibold' : 'hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-blue-400 transition-all duration-200 origin-center ${
                      isActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          <div className="hidden sm:flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-3.5 py-2 text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 rounded-lg transition-all duration-150 active:scale-[0.98]"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={onStartOnboarding}
              className="px-4 py-2 text-sm font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg shadow-subtle transition-all duration-150 active:scale-[0.98]"
            >
              Get started
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer with clean open/close transition */}
        <div
          aria-hidden={!mobileMenuOpen}
          className={`md:hidden overflow-hidden transition-all duration-200 ease-out bg-brand-dark border-white/10 ${
            mobileMenuOpen
              ? 'max-h-96 opacity-100 visible border-t py-4 px-4 pointer-events-auto'
              : 'max-h-0 opacity-0 invisible py-0 px-4 pointer-events-none'
          }`}
        >
          <div className="space-y-3">
            <nav className="flex flex-col space-y-1 text-sm text-white/85">
              {navLinks.map((item) => {
                const isActive =
                  activeView === item.view ||
                  (item.view === 'services' && activeView === 'service-detail');
                return (
                  <button
                    key={item.view}
                    type="button"
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate(item.view);
                    }}
                    className={`text-left py-2.5 px-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-white/15 text-white font-semibold'
                        : 'hover:bg-white/10 text-white/85'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
              <button
                type="button"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('login');
                }}
                className="w-full py-2.5 text-center text-sm font-medium text-white bg-white/10 hover:bg-white/15 rounded-lg transition-all duration-150 active:scale-[0.99]"
              >
                Log in
              </button>
              <button
                type="button"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartOnboarding();
                }}
                className="w-full py-2.5 text-center text-sm font-semibold text-white bg-brand hover:bg-brand-hover rounded-lg transition-all duration-150 active:scale-[0.99]"
              >
                Get started
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Public Footer */}
      <footer className="bg-brand-dark text-white/70 py-8 sm:py-9 border-t border-white/10 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.jpg"
                  alt="AIZDIGI"
                  className="h-6 w-auto object-contain rounded"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <span className="font-bold text-white text-base tracking-tight">AIZDIGI</span>
              </div>
              <p className="text-xs text-white/55 max-w-sm">
                Clear growth advice and verified professionals to help your business move forward.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 sm:gap-6 text-xs text-white/80">
              {navLinks.map((item) => (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  className="hover:text-white transition-colors"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate('legal')}
                className="hover:text-white transition-colors"
              >
                Terms & privacy
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
            <p>© 2026 AIZDIGI. All rights reserved.</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-white transition-colors"
            >
              Back to top
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
