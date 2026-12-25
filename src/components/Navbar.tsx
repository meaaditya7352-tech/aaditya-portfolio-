import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { isPlaceholderValue } from '../data/defaultPortfolio';

interface NavbarProps {
  fullName: string;
  activeSection: string;
}

const NAV_ITEMS = [
  { id: 'top', label: 'Home' },
  { id: 'projects', label: 'Works' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ fullName, activeSection }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const brandLabel = isPlaceholderValue(fullName) ? 'Aditya Raj' : fullName.trim();

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-[#090707]/90 backdrop-blur-md border-b border-white/10 shadow-[0_12px_32px_-20px_rgba(0,0,0,0.85)]'
          : 'bg-black/20 backdrop-blur-md border-b border-white/[0.07]'
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('top');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-white hover:text-orange-300 transition-colors whitespace-nowrap shrink-0 truncate max-w-[190px] sm:max-w-[230px]"
        >
          {brandLabel}
        </a>

        {/* Zone 2: Minimal 4 single-line links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-white/75"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              (item.id === 'top' && !activeSection) || activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                  isActive ? 'text-white font-semibold' : ''
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-orange-400 transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 shrink-0"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Responsive mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0B0808]/96 backdrop-blur-xl">
          <nav
            aria-label="Mobile navigation"
            className="max-w-[1200px] mx-auto px-5 py-4 flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                (item.id === 'top' && !activeSection) || activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }}
                  className={`px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-orange-500/20 text-orange-200 font-semibold'
                      : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};
