import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { KeyRound, Menu, X } from 'lucide-react';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { useInvite } from '../context/InviteContext';

const BASE_NAV_LINKS = [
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
  const { invitation, openModal } = useInvite();

  const navLinks = invitation?.haBnB
    ? [...BASE_NAV_LINKS, { label: 'B&B', to: '/bnb' }]
    : [...BASE_NAV_LINKS];

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    let rafId = 0;
    const updateScrolled = () => {
      rafId = 0;
      setScrolled(window.scrollY > 48);
    };
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateScrolled);
    };
    rafId = window.requestAnimationFrame(updateScrolled);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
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
      <div className="max-w-7xl mx-auto px-6 h-16 md:h-20 flex items-center justify-between gap-6">
        {/* Zone 1: Wordmark in Oro & Agrumi */}
        <Link
          to="/"
          className="font-serif text-xl md:text-2xl font-medium tracking-wide text-[#F3D27A] whitespace-nowrap shrink-0 hover:text-white transition-colors"
        >
          {WEDDING_CONFIG.titoloCoppia}
        </Link>

        {/* Zone 2: Clean single-line text links (B&B appears only for eligible invitees) */}
        <nav aria-label="Navigazione principale" className="hidden lg:flex items-center gap-7">
          {navLinks.map((link) => (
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

        {/* Zone 3: Invite code button + Primary RSVP CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openModal}
            aria-label={invitation ? `Invito attivo: ${invitation.nomeVisualizzato}` : 'Inserisci codice invito'}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 text-[#F3D27A] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="max-w-[120px] truncate">
              {invitation ? invitation.nomeVisualizzato : 'Codice'}
            </span>
          </button>

          <Link
            to="/rsvp"
            className="hidden sm:inline-flex items-center px-5 py-2 rounded-full text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 bg-[#9E2118] text-[#F8F2E4] border border-[#E8C15A]/60 hover:bg-[#7A1811] transition-colors"
          >
            Conferma RSVP
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Chiudi menu' : 'Apri menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 min-w-[44px] min-h-[44px] rounded-full hover:bg-white/10 inline-flex items-center justify-center text-[#F3D27A] cursor-pointer transition-colors"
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
            {navLinks.map((link) => (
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
            <div className="pt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openModal();
                }}
                className="w-full py-2.5 rounded-full border border-[#F3D27A]/60 text-[#F3D27A] text-xs font-semibold tracking-wider uppercase cursor-pointer inline-flex items-center justify-center gap-2 hover:bg-white/10 transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{invitation ? invitation.nomeVisualizzato : 'Inserisci codice invito'}</span>
              </button>
              <Link
                to="/rsvp"
                className="block w-full text-center py-3 rounded-full bg-[#9E2118] text-white text-sm font-semibold tracking-wider uppercase hover:bg-[#7A1811] transition-colors"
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
