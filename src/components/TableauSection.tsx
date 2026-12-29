import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck2, Clock, Heart, KeyRound } from 'lucide-react';
import { WEDDING_CONFIG, WEDDING_IMAGES } from '../config/weddingConfig';
import { useInvite } from '../context/InviteContext';
import { resolveTableauState } from '../utils/tableauMatcher';
import type { WeddingTable } from '../types/wedding';
import { EditorialImage } from './EditorialImage';
import { OliveSprigMark } from './GreekOrnament';

function TableMotif({ name }: { name: string }) {
  const key = name.toLowerCase();
  if (key.includes('locri')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-10 h-10 mx-auto text-[#194B73]" aria-hidden="true">
        <path d="M13 6h10l-1 4c3 2 5 6 5 11 0 5-3 9-9 9s-9-4-9-9c0-5 2-9 5-11l-1-4Z" stroke="currentColor" strokeWidth="1.25" />
        <path d="M9 12c-3 0-4 3-2 6M27 12c3 0 4 3 2 6M11 20h14" stroke="#C48F1A" strokeWidth="1.1" />
      </svg>
    );
  }
  if (key.includes('crotone')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-10 h-10 mx-auto text-[#194B73]" aria-hidden="true">
        <path d="M18 6v24M11 10v5c0 4 3 6 7 6s7-2 7-6v-5M15 9l3-3 3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (key.includes('reggio')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-10 h-10 mx-auto text-[#194B73]" aria-hidden="true">
        <path d="M6 21c3-3 6-3 9 0s6 3 9 0 6-3 6 0M6 26c3-3 6-3 9 0s6 3 9 0 6-3 6 0M18 8c-3 0-5 3-5 6 0 2 1 3 5 4 4-1 5-2 5-4 0-3-2-6-5-6Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (key.includes('bergamotto') || key.includes('cedro')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-10 h-10 mx-auto text-[#6B4A08]" aria-hidden="true">
        <ellipse cx="18" cy="20" rx="8" ry="9" fill="#D9A726" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.25" />
        <path d="M18 11c0-3 3-5 6-4-1 3-3 5-6 4ZM18 11c-2-3-5-4-7-2 1 3 4 4 7 2Z" stroke="#2E4420" strokeWidth="1.2" fill="#2E4420" fillOpacity="0.18" />
      </svg>
    );
  }
  if (key.includes('zagara')) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className="w-10 h-10 mx-auto text-[#6B4A08]" aria-hidden="true">
        <circle cx="18" cy="18" r="2.5" fill="#C48F1A" />
        <path d="M18 8c2 3 2 6 0 7-2-1-2-4 0-7ZM27 15c-2 3-5 4-7 3 0-2 3-4 7-3ZM24 27c-3-1-5-4-5-6 2-1 4 2 5 6ZM12 27c1-4 3-7 5-6 0 2-2 5-5 6ZM9 15c4-1 7 1 7 3-2 1-5 0-7-3Z" stroke="#2E4420" strokeWidth="1.15" fill="#FCF9F1" />
      </svg>
    );
  }
  return <OliveSprigMark className="w-14 h-8 mx-auto text-[#2E4420]" />;
}

export function TableauSection() {
  const { invitation, localRsvp, openModal } = useInvite();
  const [tables, setTables] = useState<WeddingTable[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDemo, setIsDemo] = useState(true);

  // Fetch published tables only after an invite code is active (avoids unnecessary Firestore reads & bundle load)
  useEffect(() => {
    if (!invitation) {
      setTables([]);
      setIsDemo(true);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    async function loadTables() {
      try {
        const [{ collection, getDocs, limit, orderBy, query }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('../lib/firebase'),
        ]);
        const q = query(collection(db, 'tables'), orderBy('ordine', 'asc'), limit(40));
        const snap = await getDocs(q);
        if (!active) return;
        if (!snap.empty) {
          const loaded = snap.docs.map((docSnap) => ({
            id: docSnap.id,
            ...(docSnap.data() as Omit<WeddingTable, 'id'>),
          }));
          setTables(loaded);
          setIsDemo(false);
        } else {
          setTables([]);
          setIsDemo(true);
        }
      } catch {
        if (active) {
          setTables([]);
          setIsDemo(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadTables();
    return () => {
      active = false;
    };
  }, [invitation]);

  const tableauState = useMemo(
    () =>
      resolveTableauState({
        invitation,
        localRsvp,
        tables,
        isDemo,
      }),
    [invitation, localRsvp, tables, isDemo]
  );

  return (
    <section id="tableau" className="py-16 md:py-24 px-6 bg-[#10324E]">
      <div className="max-w-7xl mx-auto">
        <div className="echi-frame bg-[#FCF9F1] rounded-3xl p-6 sm:p-10 md:p-14">
          <div className="greek-meander-border mb-8" aria-hidden="true" />

          {/* Header */}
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
              {invitation && (
                <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#EAF0F5] border border-[#194B73]/25 px-4 py-1.5 text-xs font-semibold text-[#194B73]">
                  <span>Invito: {invitation.nomeVisualizzato}</span>
                  <span className="text-[#194B73]/50">·</span>
                  <span className="font-classical tracking-[0.12em]">{invitation.codice}</span>
                </p>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden rounded-2xl border-2 border-[#C48F1A] bg-[#EFE5CE]">
                <EditorialImage
                  src={WEDDING_IMAGES.tableauBanner}
                  alt="Pergamena antica con busto classico greco, anfore blu cobalto, limoni, bergamotto, zagara e peperoncino calabrese"
                  width={800}
                  height={597}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="h-[2px] bg-[#C48F1A]/60 mb-10" />

          {/* Personalized Tableau Content (no search bar) */}
          {loading ? (
            <div className="max-w-xl mx-auto h-64 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] animate-pulse" />
          ) : tableauState.kind === 'no_code' ? (
            <div className="max-w-2xl mx-auto bg-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl p-8 sm:p-10 text-center shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#EAF0F5] border border-[#194B73]/25 flex items-center justify-center text-[#194B73]">
                <KeyRound className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-serif text-3xl sm:text-4xl text-[#194B73]">
                Scopri il tuo tavolo
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#4E4536]">
                Inserisci il tuo codice d’invito personale per visualizzare lo stato della tua conferma e, una volta pubblicato, il tavolo assegnato a te e alla tua famiglia.
              </p>
              <button
                type="button"
                onClick={openModal}
                className="mt-7 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#194B73] text-[#F8F2E4] text-sm font-semibold hover:bg-[#10324E] transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Inserisci codice invito</span>
              </button>
            </div>
          ) : tableauState.kind === 'not_confirmed' ? (
            <div className="max-w-2xl mx-auto bg-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl p-8 sm:p-10 text-center shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#EDF2E8] border border-[#2E4420]/25 flex items-center justify-center text-[#2E4420]">
                <CalendarCheck2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-serif text-3xl sm:text-4xl text-[#194B73]">
                Conferma prima la tua presenza
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#4E4536]">
                Ciao <strong className="text-[#1F1B14]">{invitation?.nomeVisualizzato}</strong>, non abbiamo ancora ricevuto la conferma della tua presenza. Rispondi all’invito entro il <strong className="text-[#1F1B14]">{WEDDING_CONFIG.scadenzaRsvp}</strong>: non appena confermerai, qui troverai il tuo tavolo assegnato.
              </p>
              <Link
                to="/rsvp"
                className="mt-7 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#2E4420] text-[#F8F2E4] text-sm font-semibold hover:bg-[#213217] transition-colors"
              >
                <span>Conferma la presenza</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          ) : tableauState.kind === 'declined' ? (
            <div className="max-w-2xl mx-auto bg-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl p-8 sm:p-10 text-center shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#F9EBE8] border border-[#9E2118]/25 flex items-center justify-center text-[#9E2118]">
                <Heart className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-serif text-3xl sm:text-4xl text-[#194B73]">
                Grazie per averci avvisato
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#4E4536]">
                Carissimi <strong className="text-[#1F1B14]">{invitation?.nomeVisualizzato}</strong>, ci dispiace molto che non possiate festeggiare con noi il 9 maggio, ma vi porteremo nel cuore. Se i vostri piani dovessero cambiare, potete aggiornare la risposta in qualsiasi momento nella sezione RSVP.
              </p>
              <Link
                to="/rsvp"
                className="mt-7 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full border-2 border-[#194B73] text-[#194B73] text-sm font-semibold hover:bg-[#EAF0F5] transition-colors"
              >
                <span>Aggiorna risposta RSVP</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          ) : tableauState.kind === 'pending_assignment' ? (
            <div className="max-w-2xl mx-auto bg-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl p-8 sm:p-10 text-center shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#EAF0F5] border border-[#194B73]/25 flex items-center justify-center text-[#194B73]">
                <Clock className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-serif text-3xl sm:text-4xl text-[#194B73]">
                Il tuo tavolo verrà assegnato presto
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#4E4536]">
                Grazie per aver confermato la tua presenza, <strong className="text-[#1F1B14]">{tableauState.nomeReferente || invitation?.nomeVisualizzato}</strong>! Stiamo preparando la disposizione dei tavoli per la serata a Tenuta Balzano: appena il tuo tavolo sarà assegnato e pubblicato, lo vedrai direttamente qui.
              </p>
            </div>
          ) : (
            <div className="max-w-xl mx-auto">
              <p className="text-center font-classical text-xs font-semibold tracking-[0.22em] uppercase text-[#2E4420] mb-4">
                Il tuo tavolo per la serata
              </p>
              <article className="bg-[#F8F2E4] border-2 border-[#C48F1A] rounded-3xl shadow-md overflow-hidden text-center">
                <div className="py-3.5 px-6 bg-[#194B73] text-[#F8F2E4]">
                  <span className="font-classical text-xs font-semibold tracking-[0.26em] uppercase">
                    Tavolo {String(tableauState.table.ordine).padStart(2, '0')}
                  </span>
                </div>

                <div className="px-6 sm:px-10 py-8 sm:py-10">
                  <TableMotif name={tableauState.table.nome} />

                  <h2 className="mt-4 font-classical text-3xl sm:text-4xl font-semibold tracking-wide text-[#194B73]">
                    {tableauState.table.nome}
                  </h2>

                  {tableauState.table.sottotitolo && (
                    <p className="mt-2 font-classical text-xs tracking-[0.18em] uppercase text-[#6B4A08]">
                      {tableauState.table.sottotitolo}
                    </p>
                  )}

                  {tableauState.table.invitatiDisplay &&
                    tableauState.table.invitatiDisplay.length > 0 && (
                      <div className="mt-6 pt-5 border-t border-[#CDB88E]">
                        <p className="font-classical text-[10px] font-semibold tracking-[0.22em] uppercase text-[#4E4536] mb-3">
                          Con voi al tavolo
                        </p>
                        <ul className="space-y-1.5 text-sm sm:text-base text-[#1F1B14]">
                          {tableauState.table.invitatiDisplay.map((guest, gIdx) => (
                            <li key={`${tableauState.table.id}-g-${gIdx}`}>{guest}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {tableauState.table.descrizione && (
                    <p className="mt-6 pt-4 border-t border-[#CDB88E] font-serif italic text-lg font-medium text-[#6B4A08]">
                      {tableauState.table.descrizione}
                    </p>
                  )}
                </div>
              </article>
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
