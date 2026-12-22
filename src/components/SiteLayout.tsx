import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './ContactsAndFooter';

interface SiteLayoutProps {
  children: ReactNode;
  heroOverlay?: boolean;
}

export function SiteLayout({ children, heroOverlay = false }: SiteLayoutProps) {
  const { pathname } = useLocation();
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    // Scorri in alto solo al cambio pagina reale, mai al primo mount (evita forced reflow)
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F2E4] text-[#1F1B14]">
      <Navbar overlayOnTop={heroOverlay} />
      <main className={heroOverlay ? 'flex-1' : 'flex-1 pt-16 md:pt-20'}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
