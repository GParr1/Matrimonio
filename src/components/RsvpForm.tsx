import { useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase'; // Importa la config di Firebase creata in precedenza

export default function RsvpForm() {
    const [formData, setFormData] = useState({
        nome: '',
        partecipa: 'si',
        allergie: '',
        messaggio: ''
    });
    const [caricamento, setCaricamento] = useState(false);
    const [inviato, setInviato] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setCaricamento(true);
        try {
            // Salva la risposta su Cloud Firestore (gestito nel piano senza costi)
            await addDoc(collection(db, 'rsvps'), {
                ...formData,
                dataInvio: new Date().toISOString()
            });
            setInviato(true);
        } catch (error) {
            console.error("Errore nell'invio RSVP:", error);
            alert("Si è verificato un errore. Riprova!");
        } finally {
            setCaricamento(false);
        }
    };

    if (inviato) {
        return (
            <div className="text-center p-8 bg-[#FAF9F6] border border-[#D4AF37] rounded-lg">
                <h3 className="font-serif text-2xl text-[#556B2F] mb-2">Grazie di cuore!</h3>
                <p className="text-stone-600">La tua risposta è stata registrata con successo.</p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="max-w-md mx-auto p-6 bg-[#FAF9F6] border border-stone-200 rounded-xl shadow-sm">
            <h2 className="font-serif text-3xl text-center text-[#556B2F] mb-6">Conferma Presenza</h2>

            <div className="mb-4">
                <label className="block text-sm font-medium text-stone-700 mb-1">Nome e Cognome</label>
                <input
                    type="text" required value={formData.nome}
                    onChange={(e) => setFormData({...formData, nome: e.target.value})}
                    className="w-full p-2 border border-stone-300 rounded-md focus:ring-1 focus:ring-[#556B2F] focus:outline-none"
                />
            </div>

            <div className="mb-4">
                <label className="block text-sm font-medium text-stone-700 mb-1">Parteciperai?</label>
                <select
                    value={formData.partecipa}
                    onChange={(e) => setFormData({...formData, partecipa: e.target.value})}
                    className="w-full p-2 border border-stone-300 rounded-md"
                >
                    <option value="si">Sì, con gioia!</option>
                    <option value="no">Purtroppo non potrò</option>
                </select>
            </div>

            <div className="mb-4">
                <label className="block text-sm font-medium text-stone-700 mb-1">Intolleranze o Allergie</label>
                <input
                    type="text" value={formData.allergie}
                    onChange={(e) => setFormData({...formData, allergies: e.target.value})}
                    className="w-full p-2 border border-stone-300 rounded-md"
                    placeholder="Es. Celiachia, intolleranza al lattosio..."
                />
            </div>

            <button
                type="submit" disabled={caricamento}
                className="w-full bg-[#556B2F] hover:bg-[#3F5124] text-white font-medium py-2 rounded-md transition duration-300"
            >
                {caricamento ? 'Invio in corso...' : 'Invia Conferma'}
            </button>
        </form>
    );
}
