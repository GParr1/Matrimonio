import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InviteProvider } from './context/InviteContext';
import { InviteCodeModal } from './components/InviteCodeModal';
import HomePage from './pages/HomePage';

const WeddingPage = lazy(() => import('./pages/WeddingPage'));
const RsvpPage = lazy(() => import('./pages/RsvpPage'));
const BnbPage = lazy(() => import('./pages/BnbPage'));
const TableauPage = lazy(() => import('./pages/TableauPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const GiftPage = lazy(() => import('./pages/GiftPage'));
const ContactsPage = lazy(() => import('./pages/ContactsPage'));
const GamesPage = lazy(() => import('./pages/GamesPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const WeddingAssistantWidget = lazy(() => import('./components/WeddingAssistantWidget'));

function ScrollToTop() {
  const { pathname } = useLocation();
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [pathname]);

  return null;
}

function DeferredAssistant() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const enable = () => {
      if (!cancelled) setReady(true);
    };

    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(enable, { timeout: 1500 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }

    const timer = window.setTimeout(enable, 900);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <WeddingAssistantWidget />
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <InviteProvider>
        <BrowserRouter>
          <ScrollToTop />
          <InviteCodeModal />
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#F8F2E4] flex items-center justify-center font-serif text-xl text-[#2E4420]">
                Caricamento...
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/matrimonio" element={<WeddingPage />} />
              <Route path="/rsvp" element={<RsvpPage />} />
              <Route path="/bnb" element={<BnbPage />} />
              <Route path="/tableau" element={<TableauPage />} />
              <Route path="/galleria" element={<GalleryPage />} />
              <Route path="/regalo" element={<GiftPage />} />
              <Route path="/contatti" element={<ContactsPage />} />
              <Route path="/giochi" element={<GamesPage />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <DeferredAssistant />
        </BrowserRouter>
      </InviteProvider>
    </ErrorBoundary>
  );
}
