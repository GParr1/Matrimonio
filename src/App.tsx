import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InviteProvider } from './context/InviteContext';
import { InviteCodeModal } from './components/InviteCodeModal';

const HomePage = lazy(() => import('./pages/HomePage'));
const WeddingPage = lazy(() => import('./pages/WeddingPage'));
const RsvpPage = lazy(() => import('./pages/RsvpPage'));
const BnbPage = lazy(() => import('./pages/BnbPage'));
const TableauPage = lazy(() => import('./pages/TableauPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const GiftPage = lazy(() => import('./pages/GiftPage'));
const ContactsPage = lazy(() => import('./pages/ContactsPage'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const WeddingAssistantWidget = lazy(() => import('./components/WeddingAssistantWidget'));

export default function App() {
  return (
    <ErrorBoundary>
      <InviteProvider>
        <BrowserRouter>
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
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <Suspense fallback={null}>
            <WeddingAssistantWidget />
          </Suspense>
        </BrowserRouter>
      </InviteProvider>
    </ErrorBoundary>
  );
}
