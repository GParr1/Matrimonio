import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { WEDDING_CONFIG } from '../config/weddingConfig';

const NAV_LINKS = [
  { label: 'Matrimonio', to: '/matrimonio' },
  { label: 'Tableau', to: '/tableau' },
  { label: 'Galleria', to: '/galleria' },
  { label: 'Regalo', to: '/regalo' },
] as const;

interface NavbarProps {
  overlayOnTop?: boolean;
}

export function Navbar({ overlayOnTop = false }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const useSolidSurface = !overlayOnTop || scrolled || menuOpen;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
        useSolidSurface
          ? 'bg-[#10324E] border-b-2 border-[#C48F1A] text-[#F8F2E4]'
          : 'bg-gradient-to-b from-[#10324E]/85 to-transparent text-[#F8F2E4]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-16 md:h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Wordmark in Oro & Agrumi */}
        <Link
          to="/"
          className="font-serif text-xl md:text-2xl font-medium tracking-wide text-[#F3D27A] whitespace-nowrap shrink-0 hover:text-white transition-colors"
        >
          {WEDDING_CONFIG.titoloCoppia}
        </Link>

        {/* Zone 2: Clean single-line text links */}
        <nav aria-label="Navigazione principale" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `text-sm font-medium whitespace-nowrap shrink-0 relative py-1 transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-[#E8C15A] after:transition-all after:duration-200 ${
                  isActive
                    ? 'text-[#F3D27A] after:w-full'
                    : 'text-[#F8F2E4] after:w-0 hover:text-[#F3D27A] hover:after:w-full'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action in Rosso Peperoncino */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/rsvp"
            className="hidden sm:inline-flex items-center px-5 py-2 text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 bg-[#9E2118] text-[#F8F2E4] border border-[#E8C15A]/60 hover:bg-[#7A1811] transition-colors"
          >
            Conferma RSVP
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Chiudi menu' : 'Apri menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#F3D27A] cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {menuOpen && (
        <nav
          aria-label="Navigazione mobile"
          className="lg:hidden bg-[#10324E] border-t border-[#C48F1A]/60 text-[#F8F2E4] px-6 py-5"
        >
          <div className="flex flex-col divide-y divide-[#F8F2E4]/15">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `py-3 font-serif text-xl transition-colors ${
                  isActive ? 'text-[#F3D27A]' : 'text-[#F8F2E4] hover:text-[#F3D27A]'
                }`
              }
            >
              Home
            </NavLink>
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `py-3 font-serif text-xl transition-colors ${
                    isActive ? 'text-[#F3D27A]' : 'text-[#F8F2E4] hover:text-[#F3D27A]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/contatti"
              className={({ isActive }) =>
                `py-3 font-serif text-xl transition-colors ${
                  isActive ? 'text-[#F3D27A]' : 'text-[#F8F2E4] hover:text-[#F3D27A]'
                }`
              }
            >
              Contatti
            </NavLink>
            <div className="pt-4">
              <Link
                to="/rsvp"
                className="block w-full text-center py-3 bg-[#9E2118] text-white text-sm font-semibold tracking-wider uppercase hover:bg-[#7A1811] transition-colors"
              >
                Conferma la tua presenza
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
