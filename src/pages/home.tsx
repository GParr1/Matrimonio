'use client';

import { useEffect, useState } from 'react';
import RsvpForm from '../components/RsvpForm';

export default function Home() {
    // Data del matrimonio: 9 Maggio 2027
    const targetDate = new Date('2027-05-09T11:00:00').getTime();
    const [timeLeft, setTimeLeft] = useState({ giorni: 0, ore: 0, minuti: 0, secondi: 0 });

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date().getTime();
            const difference = targetDate - now;

            if (difference <= 0) {
                clearInterval(interval);
            } else {
                setTimeLeft({
                    giorni: Math.floor(difference / (1000 * 60 * 60 * 24)),
                    ore: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
                    minuti: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
                    secondi: Math.floor((difference % (1000 * 60)) / 1000)
                });
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [targetDate]);

    return (
        <div className="min-h-screen bg-[#FAF9F6] text-stone-800 font-sans selection:bg-[#D4AF37]/30">
            {/* HERO SECTION */}
            <header className="relative flex flex-col items-center justify-center text-center px-4 py-20 border-b border-[#D4AF37]/30 bg-gradient-to-b from-[#FAF9F6] to-[#F1EFEA]">
                {/* Greca ornamentale stilizzata */}
                <div className="w-16 h-1 bg-[#556B2F] mb-6"></div>

                <p className="uppercase tracking-[0.25em] text-xs text-[#556B2F] font-semibold mb-2">Magna Grecia & Calabria</p>
                <h1 className="font-serif text-5xl md:text-7xl text-[#3F5124] mb-4 tracking-wide font-normal">
                    Giovanni & Alma
                </h1>
                <p className="font-serif italic text-lg text-stone-600 max-w-lg mb-8">
                    "Due storie, una terra, un giorno da ricordare"
                </p>

                <div className="border-y border-[#D4AF37] py-2 px-8 mb-12">
                    <span className="font-serif tracking-widest text-xl text-[#556B2F]">09 MAGGIO 2027</span>
                </div>

                {/* COUNTDOWN */}
                <div className="flex gap-4 mb-10 justify-center">
                    {Object.entries(timeLeft).map(([label, value]) => (
                        <div key={label} className="flex flex-col items-center bg-white border border-stone-200 rounded-lg p-3 min-w-[75px] shadow-sm">
                            <span className="font-serif text-2xl md:text-3xl text-[#3F5124] font-semibold">{value}</span>
                            <span className="text-[10px] uppercase tracking-wider text-stone-500 mt-1">{label}</span>
                        </div>
                    ))}
                </div>

                <a
                    href="#rsvp"
                    className="bg-[#556B2F] hover:bg-[#3F5124] text-[#FAF9F6] px-8 py-3 rounded-full font-serif tracking-wide transition duration-300 shadow-md"
                >
                    Scopri il nostro giorno
                </a>
            </header>

            {/* SEZIONE RSVP */}
            <section id="rsvp" className="py-16 px-4 bg-gradient-to-b from-[#F1EFEA] to-[#FAF9F6]">
                <div className="max-w-xl mx-auto">
                    <div className="text-center mb-10">
                        <span className="text-2xl text-[#556B2F]">❦</span>
                        <h2 className="font-serif text-4xl text-[#3F5124] mt-2 mb-2">Presenza</h2>
                        <p className="text-stone-600 font-serif italic">Saremo felici di festeggiare insieme a voi</p>
                    </div>

                    {/* Componente RSVP importato */}
                    <RsvpForm />
                </div>
            </section>
        </div>
    );
}
