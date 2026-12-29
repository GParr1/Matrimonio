import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BedDouble,
  CalendarHeart,
  Camera,
  CheckCircle2,
  Gift,
  Home,
  KeyRound,
  LayoutGrid,
  Phone,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { useInvite } from '../context/InviteContext';
import { getPrefetchHandlers } from '../utils/routePrefetch';

const BASE_NAV_LINKS = [
  { label: 'Matrimonio', to: '/matrimonio' },
  { label: 'Tableau', to: '/tableau' },
  { label: 'Galleria', to: '/galleria' },
  { label: 'Giochi', to: '/giochi' },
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

  const isMoreActive =
    menuOpen ||
    pathname === '/tableau' ||
    pathname === '/giochi' ||
    pathname === '/regalo' ||
    pathname === '/bnb' ||
    pathname === '/contatti' ||
    pathname.startsWith('/admin');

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

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const useSolidSurface = !overlayOnTop || scrolled;

  const handleNavClick = (to: string) => {
    setMenuOpen(false);
    if (pathname === to) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
          useSolidSurface
            ? 'bg-[#10324E] border-b-2 border-[#C48F1A] text-[#F8F2E4]'
            : 'bg-gradient-to-b from-[#10324E]/85 to-transparent text-[#F8F2E4]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 md:h-20 flex items-center justify-between gap-4 md:gap-6">
          {/* Zone 1: Wordmark in Oro & Agrumi */}
          <Link
            to="/"
            onClick={() => handleNavClick('/')}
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
                {...getPrefetchHandlers(link.to)}
                onClick={() => handleNavClick(link.to)}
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

          {/* Zone 3: Invite code button + Primary RSVP CTA (desktop) / compact Codice pill (mobile) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openModal}
              aria-label={invitation ? `Invito attivo: ${invitation.nomeVisualizzato}` : 'Inserisci codice invito'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 text-[#F3D27A] border border-[#F3D27A]/40 lg:border-transparent bg-[#10324E]/45 lg:bg-transparent hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-[110px] sm:max-w-[120px] truncate">
                {invitation ? invitation.nomeVisualizzato : 'Codice'}
              </span>
            </button>

            <Link
              to="/rsvp"
              {...getPrefetchHandlers('/rsvp')}
              onClick={() => handleNavClick('/rsvp')}
              className="hidden lg:inline-flex items-center px-5 py-2 rounded-full text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 bg-[#9E2118] text-[#F8F2E4] border border-[#E8C15A]/60 hover:bg-[#7A1811] transition-colors"
            >
              Conferma RSVP
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile App-Style Bottom Navigation Bar (sempre con icona + nome pagina) */}
      <nav
        aria-label="Navigazione mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#10324E] border-t-2 border-[#C48F1A] pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(16,50,78,0.28)]"
      >
        <div className="grid grid-cols-5 h-[4.25rem] items-end pb-2 px-1">
          <NavLink
            to="/matrimonio"
            {...getPrefetchHandlers('/matrimonio')}
            onClick={() => handleNavClick('/matrimonio')}
            className={({ isActive }) =>
              `flex flex-col items-center justify-end gap-1 py-1 rounded-xl transition-colors ${
                isActive ? 'text-[#F3D27A]' : 'text-[#F8F2E4]/90 hover:text-[#F3D27A]'
              }`
            }
          >
            <CalendarHeart className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-tight leading-tight whitespace-nowrap">
              Matrimonio
            </span>
          </NavLink>

          <NavLink
            to="/galleria"
            {...getPrefetchHandlers('/galleria')}
            onClick={() => handleNavClick('/galleria')}
            className={({ isActive }) =>
              `flex flex-col items-center justify-end gap-1 py-1 rounded-xl transition-colors ${
                isActive ? 'text-[#F3D27A]' : 'text-[#F8F2E4]/90 hover:text-[#F3D27A]'
              }`
            }
          >
            <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-tight leading-tight whitespace-nowrap">
              Galleria
            </span>
          </NavLink>

          {/* Centered Raised Home Button con nome pagina ben visibile */}
          <NavLink
            to="/"
            end
            onClick={() => handleNavClick('/')}
            aria-label="Home"
            className="flex flex-col items-center justify-end gap-1 py-1"
          >
            <span
              className={`-mt-6 w-12 h-12 rounded-full border-[3px] border-[#FCF9F1] shadow-lg flex items-center justify-center transition-transform active:scale-95 shrink-0 ${
                pathname === '/'
                  ? 'bg-[#E8C15A] text-[#10324E]'
                  : 'bg-[#C48F1A] text-[#10324E] hover:bg-[#D8A42E]'
              }`}
            >
              <Home className="w-5 h-5" aria-hidden="true" />
            </span>
            <span
              className={`text-[11px] font-semibold tracking-tight leading-tight whitespace-nowrap ${
                pathname === '/' ? 'text-[#F3D27A]' : 'text-[#F8F2E4]/90'
              }`}
            >
              Home
            </span>
          </NavLink>

          <NavLink
            to="/rsvp"
            {...getPrefetchHandlers('/rsvp')}
            onClick={() => handleNavClick('/rsvp')}
            className={({ isActive }) =>
              `flex flex-col items-center justify-end gap-1 py-1 rounded-xl transition-colors ${
                isActive ? 'text-[#F3D27A]' : 'text-[#F8F2E4]/90 hover:text-[#F3D27A]'
              }`
            }
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-tight leading-tight whitespace-nowrap">
              RSVP
            </span>
          </NavLink>

          <button
            type="button"
            aria-label={menuOpen ? 'Chiudi menu altro' : 'Apri menu altro'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-end gap-1 py-1 rounded-xl cursor-pointer transition-colors ${
              isMoreActive ? 'text-[#F3D27A]' : 'text-[#F8F2E4]/90 hover:text-[#F3D27A]'
            }`}
          >
            {menuOpen ? (
              <X className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <LayoutGrid className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span className="text-[11px] font-semibold tracking-tight leading-tight whitespace-nowrap">
              Altro
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile "Altro" Bottom Sheet Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[55] lg:hidden flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Altre sezioni"
        >
          <button
            type="button"
            aria-label="Chiudi menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-[#10324E]/60 backdrop-blur-[2px] cursor-pointer"
          />
          <div className="relative bg-[#FCF9F1] border-t-2 border-[#C48F1A] rounded-t-3xl shadow-2xl px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[82dvh] overflow-y-auto overscroll-contain">
            <div className="w-12 h-1.5 rounded-full bg-[#CDB88E] mx-auto mb-4" aria-hidden="true" />
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="font-serif text-2xl text-[#10324E]">Esplora il matrimonio</p>
              <button
                type="button"
                aria-label="Chiudi"
                onClick={() => setMenuOpen(false)}
                className="w-9 h-9 rounded-full bg-[#EAF0F5] text-[#10324E] flex items-center justify-center hover:bg-[#D7E3EE] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <NavLink
                to="/tableau"
                {...getPrefetchHandlers('/tableau')}
                onClick={() => handleNavClick('/tableau')}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-2 px-3 py-4 rounded-2xl border text-center transition-colors min-h-[84px] ${
                    isActive
                      ? 'bg-[#194B73] border-[#194B73] text-white'
                      : 'bg-white border-[#CDB88E]/80 text-[#10324E] hover:border-[#C48F1A]'
                  }`
                }
              >
                <Users className="w-5 h-5 shrink-0 text-[#C48F1A]" aria-hidden="true" />
                <span className="font-semibold text-xs leading-tight">Tableau Mariage</span>
              </NavLink>

              <NavLink
                to="/giochi"
                {...getPrefetchHandlers('/giochi')}
                onClick={() => handleNavClick('/giochi')}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-2 px-3 py-4 rounded-2xl border text-center transition-colors min-h-[84px] ${
                    isActive
                      ? 'bg-[#194B73] border-[#194B73] text-white'
                      : 'bg-white border-[#CDB88E]/80 text-[#10324E] hover:border-[#C48F1A]'
                  }`
                }
              >
                <Trophy className="w-5 h-5 shrink-0 text-[#C48F1A]" aria-hidden="true" />
                <span className="font-semibold text-xs leading-tight">Giochi &amp; Classifica</span>
              </NavLink>

              <NavLink
                to="/regalo"
                {...getPrefetchHandlers('/regalo')}
                onClick={() => handleNavClick('/regalo')}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-2 px-3 py-4 rounded-2xl border text-center transition-colors min-h-[84px] ${
                    isActive
                      ? 'bg-[#194B73] border-[#194B73] text-white'
                      : 'bg-white border-[#CDB88E]/80 text-[#10324E] hover:border-[#C48F1A]'
                  }`
                }
              >
                <Gift className="w-5 h-5 shrink-0 text-[#C48F1A]" aria-hidden="true" />
                <span className="font-semibold text-xs leading-tight">Regalo</span>
              </NavLink>

              {invitation?.haBnB && (
                <NavLink
                  to="/bnb"
                  {...getPrefetchHandlers('/bnb')}
                  onClick={() => handleNavClick('/bnb')}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-2 px-3 py-4 rounded-2xl border text-center transition-colors min-h-[84px] ${
                      isActive
                        ? 'bg-[#194B73] border-[#194B73] text-white'
                        : 'bg-white border-[#CDB88E]/80 text-[#10324E] hover:border-[#C48F1A]'
                    }`
                  }
                >
                  <BedDouble className="w-5 h-5 shrink-0 text-[#C48F1A]" aria-hidden="true" />
                  <span className="font-semibold text-xs leading-tight">Il tuo B&amp;B</span>
                </NavLink>
              )}

              <NavLink
                to="/contatti"
                {...getPrefetchHandlers('/contatti')}
                onClick={() => handleNavClick('/contatti')}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-2 px-3 py-4 rounded-2xl border text-center transition-colors min-h-[84px] ${
                    isActive
                      ? 'bg-[#194B73] border-[#194B73] text-white'
                      : 'bg-white border-[#CDB88E]/80 text-[#10324E] hover:border-[#C48F1A]'
                  }`
                }
              >
                <Phone className="w-5 h-5 shrink-0 text-[#C48F1A]" aria-hidden="true" />
                <span className="font-semibold text-xs leading-tight">Contatti</span>
              </NavLink>

              <NavLink
                to="/admin"
                onClick={() => handleNavClick('/admin')}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-2 px-3 py-4 rounded-2xl border text-center transition-colors min-h-[84px] ${
                    isActive
                      ? 'bg-[#10324E] border-[#10324E] text-[#F3D27A]'
                      : 'bg-white border-[#CDB88E]/60 text-[#4E4536] hover:border-[#194B73] hover:text-[#10324E]'
                  }`
                }
              >
                <ShieldCheck className="w-5 h-5 shrink-0 text-[#194B73]" aria-hidden="true" />
                <span className="font-semibold text-xs leading-tight">Area Sposi</span>
              </NavLink>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openModal();
                }}
                className={`${
                  invitation?.haBnB ? 'col-span-2 flex-row py-3.5 min-h-[56px]' : 'flex-col py-4 min-h-[84px]'
                } flex items-center justify-center gap-2 px-3 rounded-2xl border bg-[#F2E3BA]/60 border-[#C48F1A]/70 text-[#10324E] hover:bg-[#F2E3BA] cursor-pointer text-center transition-colors`}
              >
                <KeyRound className="w-5 h-5 shrink-0 text-[#194B73]" aria-hidden="true" />
                <span className="font-semibold text-xs leading-tight truncate max-w-full">
                  {invitation ? `Invito: ${invitation.nomeVisualizzato}` : 'Codice invito'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
