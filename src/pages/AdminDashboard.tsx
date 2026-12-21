import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { auth, db } from '../firebase';
import AdminLogin from '../components/Admin/AdminLogin';

export default function AdminDashboard() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [invitati, setInvitati] = useState([]);

    // 1. Controlla lo stato di login degli sposi
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    // 2. Ascolta i dati dei RSVP in tempo reale da Firestore
    useEffect(() => {
        if (!user) return;

        const q = query(collection(db, 'rsvps'), orderBy('dataInvio', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const dati = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setInvitati(dati);
        });

        return () => unsubscribe();
    }, [user]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center font-serif text-[#556B2F]">
                Verifica credenziali...
            </div>
        );
    }

    // Mostra il Login se gli sposi non sono autenticati
    if (!user) {
        return <AdminLogin onLoginSuccess={() => {}} />;
    }

    // Calcola statistiche rapide
    const confermati = invitati.filter(i => i.partecipa === 'si').length;
    const assenti = invitati.filter(i => i.partecipa === 'no').length;

    return (
        <div className="min-h-screen bg-[#FAF9F6] text-stone-800 p-6 md:p-12">
            <div className="max-w-4xl mx-auto">

                {/* HEADER */}
                <div className="flex flex-col sm:flex-row justify-between items-center mb-8 border-b border-[#D4AF37]/30 pb-6">
                    <div>
                        <h1 className="font-serif text-3xl text-[#3F5124]">Dashboard Sposi</h1>
                        <p className="text-sm text-stone-500 italic mt-1">Gestione risposte e conferme</p>
                    </div>
                    <button
                        onClick={() => signOut(auth)}
                        className="mt-4 sm:mt-0 bg-[#556B2F] hover:bg-[#3F5124] text-white px-5 py-2 rounded-full font-serif text-sm transition"
                    >
                        Disconnetti
                    </button>
                </div>

                {/* STATISTICHE */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
                        <p className="text-xs uppercase text-stone-500">Risposte Totali</p>
                        <p className="font-serif text-3xl text-[#3F5124] mt-1">{invitati.length}</p>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm border-l-4 border-l-[#556B2F]">
                        <p className="text-xs uppercase text-stone-500">Sì, partecipano</p>
                        <p className="font-serif text-3xl text-[#556B2F] mt-1">{confermati}</p>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
                        <p className="text-xs uppercase text-stone-500">Non partecipano</p>
                        <p className="font-serif text-3xl text-stone-500 mt-1">{assenti}</p>
                    </div>
                </div>

                {/* TABELLA INVITATI */}
                <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                            <tr className="bg-[#F1EFEA] text-[#3F5124] font-serif text-sm border-b border-stone-200">
                                <th className="p-4">Invitato</th>
                                <th className="p-4">Presenza</th>
                                <th className="p-4">Intolleranze / Note</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100 text-sm">
                            {invitati.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="p-8 text-center text-stone-400 italic">
                                        Nessuna risposta ricevuta.
                                    </td>
                                </tr>
                            ) : (
                                invitati.map((invitato) => (
                                    <tr key={invitato.id} className="hover:bg-[#FAF9F6]/30">
                                        <td className="p-4 font-medium">{invitato.nome}</td>
                                        <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-serif ${
                            invitato.partecipa === 'si' ? 'bg-[#556B2F]/10 text-[#556B2F]' : 'bg-stone-100 text-stone-500'
                        }`}>
                          {invitato.partecipa === 'si' ? 'Sì' : 'No'}
                        </span>
                                        </td>
                                        <td className="p-4 text-stone-600 italic">{invitato.allergie || 'Nessuna'}</td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
    );
}
