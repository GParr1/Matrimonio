import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../firebase';

interface LoginProps {
    onLoginSuccess: () => void;
}

export default function AdminLogin({ onLoginSuccess }: LoginProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errore, setErrore] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrore('');
        try {
            // Effettua l'accesso sicuro tramite Firebase Auth
            await signInWithEmailAndPassword(auth, email, password);
            onLoginSuccess();
        } catch (err) {
            setErrore("Credenziali non corrette. Riprova!");
        }
    };

    return (
        <div className="max-w-md mx-auto mt-12 p-8 bg-[#FAF9F6] border border-[#D4AF37]/40 rounded-xl shadow-md">
            <h2 className="font-serif text-2xl text-center text-[#3F5124] mb-6">Area Riservata Sposi</h2>
            {errore && <p className="text-red-600 text-sm text-center mb-4">{errore}</p>}

            <form onSubmit={handleLogin} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">E-mail</label>
                    <input
                        type="email" required value={email} onChange={e => setEmail(e.target.value)}
                        className="w-full p-2 border border-stone-300 rounded-md focus:ring-1 focus:ring-[#556B2F] focus:outline-none"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1">Password</label>
                    <input
                        type="password" required value={password} onChange={e => setPassword(e.target.value)}
                        className="w-full p-2 border border-stone-300 rounded-md focus:ring-1 focus:ring-[#556B2F] focus:outline-none"
                    />
                </div>
                <button
                    type="submit"
                    className="w-full bg-[#556B2F] hover:bg-[#3F5124] text-white py-2 rounded-md transition duration-300 font-serif"
                >
                    Accedi alla Dashboard
                </button>
            </form>
        </div>
    );
}
