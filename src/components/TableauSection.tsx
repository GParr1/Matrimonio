import { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { Search } from 'lucide-react';
import { db } from '../lib/firebase';
import { DEFAULT_DEMO_TABLES, WEDDING_CONFIG, WEDDING_IMAGES } from '../config/weddingConfig';
import type { WeddingTable } from '../types/wedding';
import { EditorialImage } from './EditorialImage';
import { OliveSprigMark } from './GreekOrnament';

function TableMotif({ name }: { name: string }) {
  const key = name.toLowerCase();
  if (key.includes('locri')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8 mx-auto text-[#194B73]" aria-hidden="true">
        <path d="M13 6h10l-1 4c3 2 5 6 5 11 0 5-3 9-9 9s-9-4-9-9c0-5 2-9 5-11l-1-4Z" stroke="currentColor" strokeWidth="1.25" />
        <path d="M9 12c-3 0-4 3-2 6M27 12c3 0 4 3 2 6M11 20h14" stroke="#C48F1A" strokeWidth="1.1" />
      </svg>
    );
  }
  if (key.includes('crotone')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8 mx-auto text-[#194B73]" aria-hidden="true">
        <path d="M18 6v24M11 10v5c0 4 3 6 7 6s7-2 7-6v-5M15 9l3-3 3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (key.includes('reggio')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8 mx-auto text-[#194B73]" aria-hidden="true">
        <path d="M6 21c3-3 6-3 9 0s6 3 9 0 6-3 6 0M6 26c3-3 6-3 9 0s6 3 9 0 6-3 6 0M18 8c-3 0-5 3-5 6 0 2 1 3 5 4 4-1 5-2 5-4 0-3-2-6-5-6Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (key.includes('bergamotto') || key.includes('cedro')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8 mx-auto text-[#6B4A08]" aria-hidden="true">
        <ellipse cx="18" cy="20" rx="8" ry="9" fill="#D9A726" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.25" />
        <path d="M18 11c0-3 3-5 6-4-1 3-3 5-6 4ZM18 11c-2-3-5-4-7-2 1 3 4 4 7 2Z" stroke="#2E4420" strokeWidth="1.2" fill="#2E4420" fillOpacity="0.18" />
      </svg>
    );
  }
  if (key.includes('zagara')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8 mx-auto text-[#6B4A08]" aria-hidden="true">
        <circle cx="18" cy="18" r="2.5" fill="#C48F1A" />
        <path d="M18 8c2 3 2 6 0 7-2-1-2-4 0-7ZM27 15c-2 3-5 4-7 3 0-2 3-4 7-3ZM24 27c-3-1-5-4-5-6 2-1 4 2 5 6ZM12 27c1-4 3-7 5-6 0 2-2 5-5 6ZM9 15c4-1 7 1 7 3-2 1-5 0-7-3Z" stroke="#2E4420" strokeWidth="1.15" fill="#FCF9F1" />
      </svg>
    );
  }
  return (
    <OliveSprigMark className="w-12 h-7 mx-auto text-[#2E4420]" />
  );
}

export function TableauSection() {
  const [tables, setTables] = useState<WeddingTable[]>(DEFAULT_DEMO_TABLES);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    async function loadTables() {
      try {
        const q = query(collection(db, 'tables'), orderBy('ordine', 'asc'), limit(40));
        const snap = await getDocs(q);
        if (!active) return;
        if (!snap.empty) {
          const loaded = snap.docs.map((doc) => ({
            id: doc.id,
            ...(doc.data() as Omit<WeddingTable, 'id'>),
          }));
          setTables(loaded);
          setIsDemo(false);
        }
      } catch {
        // Fallback ai tavoli dimostrativi Echi di Magna Grecia
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadTables();
    return () => {
      active = false;
    };
  }, []);

  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tables;
    return tables.filter((table) => {
      const matchesTitle = table.nome.toLowerCase().includes(q);
      const matchesDesc = (table.descrizione || '').toLowerCase().includes(q);
      const matchesGuest = (table.invitatiDisplay || []).some((guest) =>
        guest.toLowerCase().includes(q)
      );
      return matchesTitle || matchesDesc || matchesGuest;
    });
  }, [tables, searchQuery]);

  return (
    <section id="tableau" className="py-16 md:py-24 px-6 bg-[#10324E]">
      <div className="max-w-7xl mx-auto">
        {/* Grand Parchment Tableau Poster Frame */}
        <div className="echi-frame bg-[#FCF9F1] rounded-3xl p-6 sm:p-10 md:p-14">
          <div className="greek-meander-border mb-8" aria-hidden="true" />

          {/* Header inspired by user's Tableau Mariage reference */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
            <div className="lg:col-span-7 text-center lg:text-left">
              <p className="font-classical text-[11px] sm:text-xs font-semibold tracking-[0.26em] uppercase text-[#9E2118]">
                Il Nostro · {WEDDING_CONFIG.tema}
              </p>
              <h1 className="mt-2 font-serif italic text-5xl sm:text-6xl font-semibold text-[#194B73] leading-[1.02]">
                Tableau Mariage
              </h1>
              <p className="mt-3 font-classical text-xs sm:text-sm tracking-[0.18em] uppercase text-[#6B4A08]">
                La Calabria · Dalle radici della Magna Grecia alle nostre tradizioni
              </p>
              <p className="mt-3 font-serif italic text-xl text-[#2E4420] font-medium">
                {WEDDING_CONFIG.citazioneHero}
              </p>

              <div className="mt-6 max-w-md mx-auto lg:mx-0 relative">
                <Search
                  className="w-4 h-4 text-[#194B73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cerca il tuo nome o il tavolo..."
                  aria-label="Cerca nel tableau mariage"
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F8F2E4] border-2 border-[#194B73]/35 text-sm text-[#1F1B14] focus:border-[#194B73] focus:outline-none transition-colors"
                />
              </div>

              {isDemo && !loading && (
                <p className="mt-2.5 text-xs text-[#4E4536] italic">
                  Anteprima degli 8 tavoli del tema Echi di Magna Grecia — personalizzabili dalla Dashboard Sposi.
                </p>
              )}
            </div>

            <figure className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden rounded-2xl border-2 border-[#C48F1A] bg-[#EFE5CE]">
                <EditorialImage
                  src={WEDDING_IMAGES.tableauBanner}
                  alt="Pergamena antica con busto classico greco, anfore blu cobalto, limoni, bergamotto, zagara e peperoncino calabrese"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="mt-2 text-center font-serif italic text-xs text-[#4E4536]">
                Fig. 03 — Ispirazione Echi di Magna Grecia · Tenuta Balzano, Maida
              </figcaption>
            </figure>
          </div>

          <div className="h-[2px] bg-[#C48F1A]/60 mb-10" />

          {/* 4x2 Parchment Table Grid with Rotating Palette Headers */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-56 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] animate-pulse"
                />
              ))}
            </div>
          ) : filteredTables.length === 0 ? (
            <div className="py-14 text-center">
              <p className="font-serif text-2xl text-[#1F1B14]">
                Nessun tavolo trovato per “{searchQuery}”
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 text-sm font-semibold text-[#194B73] underline underline-offset-4 cursor-pointer"
              >
                Mostra tutti i tavoli
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredTables.map((table, idx) => {
                const headerStyles = [
                  'bg-[#194B73] text-[#F8F2E4]',
                  'bg-[#2E4420] text-[#F8F2E4]',
                  'bg-[#9E2118] text-[#F8F2E4]',
                  'bg-[#C48F1A] text-[#10324E]',
                ];
                const headerClass = headerStyles[idx % headerStyles.length];
                return (
                  <article
                    key={table.id}
                    className="bg-[#F8F2E4] border border-[#C48F1A] rounded-2xl shadow-sm overflow-hidden text-center flex flex-col"
                  >
                    <div className={`py-2.5 px-4 ${headerClass}`}>
                      <span className="font-classical text-[10px] font-semibold tracking-[0.22em] uppercase">
                        Tavolo {String(table.ordine).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="px-5 py-6 flex flex-col flex-1">
                      <TableMotif name={table.nome} />

                      <h2 className="mt-3 font-classical text-xl font-semibold tracking-wide text-[#194B73]">
                        {table.nome}
                      </h2>

                      {table.invitatiDisplay && table.invitatiDisplay.length > 0 ? (
                        <ul className="mt-4 space-y-1 text-sm text-[#1F1B14] flex-1">
                          {table.invitatiDisplay.map((guest, gIdx) => (
                            <li key={`${table.id}-g-${gIdx}`}>{guest}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-4 text-xs italic text-[#4E4536] flex-1">
                          Nomi in aggiornamento
                        </p>
                      )}

                      {table.descrizione && (
                        <p className="mt-5 pt-3 border-t border-[#CDB88E] font-serif italic text-[15px] font-medium text-[#6B4A08]">
                          {table.descrizione}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Closing Parchment Seal */}
          <div className="mt-12 text-center">
            <p className="font-serif italic text-2xl font-medium text-[#9E2118]">
              {WEDDING_CONFIG.sigilloFinale}
            </p>
            <div className="greek-meander-border mt-6" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
