import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { WEDDING_CONFIG, WEDDING_IMAGES } from '../config/weddingConfig';
import { EditorialImage } from './EditorialImage';

interface CountdownState {
  giorni: number;
  ore: number;
  minuti: number;
  secondi: number;
}

function calculateRemaining(targetMs: number): CountdownState {
  const diff = Math.max(0, targetMs - Date.now());
  return {
    giorni: Math.floor(diff / (1000 * 60 * 60 * 24)),
    ore: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minuti: Math.floor((diff / (1000 * 60)) % 60),
    secondi: Math.floor((diff / 1000) % 60),
  };
}

export function HeroSection() {
  const targetMs = useMemo(
    () => new Date(WEDDING_CONFIG.dataTargetIso).getTime(),
    []
  );
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    calculateRemaining(targetMs)
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(calculateRemaining(targetMs));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetMs]);

  const countdownItems = [
    { label: 'Giorni', value: countdown.giorni },
    { label: 'Ore', value: countdown.ore },
    { label: 'Minuti', value: countdown.minuti },
    { label: 'Secondi', value: countdown.secondi },
  ];

  return (
    <section
      id="home"
      className="relative min-h-[100svh] flex flex-col justify-end overflow-hidden bg-[#10324E]"
    >
      {/* Background Photography */}
      <div className="absolute inset-0">
        <EditorialImage
          src={WEDDING_IMAGES.hero}
          alt="Colonne doriche della Magna Grecia affacciate sul mare Ionio in Calabria al tramonto"
          loading="eager"
          className="w-full h-full object-cover object-center"
          fallbackTitle="Magna Grecia · Calabria"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#10324E]/95 via-[#10324E]/45 to-[#10324E]/35"
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-6 pt-28 pb-12 md:pb-14 text-[#F8F2E4]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl"
        >
          <p className="font-classical text-xs sm:text-sm font-medium tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
            {WEDDING_CONFIG.tema} · {WEDDING_CONFIG.dataTesto}
          </p>

          <h1 className="font-serif text-5xl sm:text-7xl lg:text-[5.5rem] font-medium leading-[0.98] tracking-tight text-white">
            {WEDDING_CONFIG.sposo}{' '}
            <span className="italic font-normal text-[#F3D27A]">&amp;</span>{' '}
            {WEDDING_CONFIG.sposa}
          </h1>

          <p className="mt-4 font-serif italic text-2xl sm:text-3xl text-[#F8F2E4] leading-snug max-w-xl">
            “{WEDDING_CONFIG.citazioneHero}”
          </p>

          <p className="mt-2.5 text-xs sm:text-sm tracking-[0.14em] uppercase text-[#F3D27A]">
            Chiesa di San Domenico, Lamezia Terme · Ore 16:00 · Tenuta Balzano, Maida
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/matrimonio"
              className="inline-flex items-center justify-center px-7 py-3 bg-[#C48F1A] text-[#10324E] text-sm font-bold tracking-wide hover:bg-[#D8A42E] transition-colors whitespace-nowrap"
            >
              Scopri il nostro giorno
            </Link>
            <Link
              to="/rsvp"
              className="inline-flex items-center justify-center px-7 py-3 bg-[#2E4420] text-[#F8F2E4] border border-[#F3D27A]/50 text-sm font-semibold tracking-wide hover:bg-[#213217] transition-colors whitespace-nowrap"
            >
              Conferma la presenza
            </Link>
          </div>
        </motion.div>

        {/* Rich Blu Ceramica Countdown Strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 md:mt-14 pt-6 border-t-2 border-[#C48F1A] flex flex-col sm:flex-row sm:items-end justify-between gap-6"
        >
          <div className="grid grid-cols-4 gap-6 sm:gap-10 max-w-md">
            {countdownItems.map((item) => (
              <div key={item.label}>
                <div className="font-serif text-3xl sm:text-4xl font-semibold text-[#F3D27A] tabular-nums leading-none">
                  {String(item.value).padStart(2, '0')}
                </div>
                <div className="mt-1.5 text-[11px] font-medium tracking-[0.18em] uppercase text-[#F8F2E4]">
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs sm:text-sm text-[#F8F2E4] max-w-sm leading-relaxed sm:text-right">
            {WEDDING_CONFIG.sottotitoloHero}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
