import { ExternalLink, MapPin, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { EditorialImage } from './EditorialImage';

export function WeddingDetailsSection() {
  return (
    <section id="matrimonio" className="bg-[#F8F2E4]">
      {/* Blu Ceramica Page Banner */}
      <div className="bg-[#194B73] text-[#F8F2E4] py-16 md:py-20 px-6 border-b-4 border-[#C48F1A]">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-classical text-xs tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
            {WEDDING_CONFIG.tema} · La Giornata
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-white">
            Il Nostro Matrimonio
          </h1>
          <div className="greek-meander-border w-40 mx-auto my-5" aria-hidden="true" />
          <p className="text-[15px] text-[#F8F2E4]/95 leading-relaxed">
            Il 9 maggio 2027 ci ritroveremo alle ore 16:00 alla Chiesa di San Domenico (Nicastro, Lamezia Terme) e poi celebreremo insieme tra gli ulivi e la Sala Cristal di Tenuta Balzano a Maida.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-16 md:py-24">
        {/* Cerimonia (Blu Ceramica) & Ricevimento (Verde Ulivo) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-stretch">
          {WEDDING_CONFIG.luoghi.map((luogo, idx) => {
            const isCeremony = idx === 0;
            const headerBg = isCeremony ? 'bg-[#194B73]' : 'bg-[#2E4420]';
            const btnBg = isCeremony
              ? 'bg-[#194B73] hover:bg-[#10324E]'
              : 'bg-[#2E4420] hover:bg-[#213217]';

            return (
              <motion.article
                key={luogo.momento}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col bg-[#FCF9F1] border-2 border-[#C48F1A] overflow-hidden"
              >
                <div className={`${headerBg} text-[#F8F2E4] px-6 py-4 flex items-center justify-between gap-3`}>
                  <span className="font-classical text-xs tracking-[0.2em] uppercase text-[#F3D27A]">
                    {luogo.momento}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white tabular-nums">
                    <Clock className="w-4 h-4 text-[#F3D27A]" aria-hidden="true" />
                    <span>{luogo.orario}</span>
                  </span>
                </div>

                <div className="aspect-[16/10] w-full overflow-hidden bg-[#EFE5CE]">
                  <EditorialImage
                    src={luogo.immagine}
                    alt={`${luogo.momento} — ${luogo.nome}`}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>

                <div className="p-7 sm:p-8 flex flex-col flex-1">
                  <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1F1B14]">
                    {luogo.nome}
                  </h2>

                  <p className="mt-2 inline-flex items-start gap-2 text-sm font-medium text-[#9E2118]">
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{luogo.indirizzo}</span>
                  </p>

                  <p className="mt-4 text-[15px] leading-relaxed text-[#4E4536] flex-1">
                    {luogo.descrizione}
                  </p>

                  <p className="mt-4 font-serif italic text-xs text-[#4E4536]">
                    {luogo.didascaliaFigura}
                  </p>

                  <div className="mt-7 pt-5 border-t border-[#CDB88E]">
                    <a
                      href={luogo.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-semibold transition-colors whitespace-nowrap ${btnBg}`}
                    >
                      <span>Apri su Google Maps</span>
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Programma Orario su banda Oro & Agrumi */}
        <div className="mt-16 bg-[#F2E3BA] border-2 border-[#C48F1A] p-7 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#C48F1A]/60">
            <div>
              <p className="font-classical text-xs font-medium tracking-[0.22em] uppercase text-[#6B4A08]">
                Scansione del giorno
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#10324E]">
                Il programma del 9 Maggio
              </h2>
            </div>
            <p className="text-xs font-medium text-[#4E4536]">
              Orari indicativi · Lamezia Terme &amp; Maida
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-6">
            {WEDDING_CONFIG.programmaGiornata.map((item) => (
              <div key={item.ora} className="flex gap-4 items-baseline pb-4 border-b border-[#C48F1A]/45">
                <dt className="font-serif text-3xl font-semibold text-[#9E2118] tabular-nums shrink-0 w-16">
                  {item.ora}
                </dt>
                <dd className="text-sm font-medium text-[#1F1B14] leading-relaxed">
                  {item.voce}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
