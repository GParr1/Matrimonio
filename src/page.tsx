import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
// Vite creerà dei chunk JS separati per queste pagine!
const Home = lazy(() => import('./pages/Home'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard')); // La dashboard degli sposi

export default function Page() {
    return (
        <Router>
            {/* Suspense mostra un caricamento elegante mentre il browser scarica il chunk richiesto */}
            <Suspense fallback={
                <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center font-serif text-[#556B2F]">
                    Caricamento...
                </div>
            }>
                <Routes>
                    {/* Percorso pubblico per gli invitati */}
                    <Route path="/" element={<Home />} />

                    {/* Percorso privato (caricato solo all'occorrenza nel browser) */}
                    <Route path="/admin" element={<AdminDashboard />} />
                </Routes>
            </Suspense>
        </Router>
    );
}
