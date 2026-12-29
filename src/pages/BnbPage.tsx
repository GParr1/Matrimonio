import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Clock,
  ExternalLink,
  Info,
  KeyRound,
  MapPin,
  Phone,
} from 'lucide-react';
import { SiteLayout } from '../components/SiteLayout';
import { useInvite } from '../context/InviteContext';
import { WEDDING_CONFIG } from '../config/weddingConfig';

export default function BnbPage() {
  const { invitation, assignedBnb, loadingBnb, openModal } = useInvite();

  return (
    <SiteLayout>
      <section id="bnb" className="bg-[#F8F2E4]">
        {/* Verde Ulivo Header Band */}
        <div className="bg-[#2E4420] text-[#F8F2E4] py-16 md:py-20 px-6 border-b-4 border-[#C48F1A]">
          <div className="max-w-3xl mx-auto text-center">
            <p className="font-classical text-xs tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
              Ospitalità · {WEDDING_CONFIG.dataTesto}
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl font-medium text-white">
              Il tuo B&amp;B
            </h1>
            <div className="greek-meander-border w-64 sm:w-80 md:w-[26rem] max-w-full mx-auto my-5" aria-hidden="true" />
            <p className="text-[15px] text-[#F8F2E4]/95 leading-relaxed">
              {invitation?.haBnB
                ? 'Per chi viene da lontano desideriamo rendere il soggiorno sereno e speciale: la notte del matrimonio è offerta da noi.'
                : 'Informazioni utili per soggiornare comodamente nei pressi della Chiesa di San Domenico a Lamezia Terme.'}
            </p>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-6 py-16 md:py-24">
          {!invitation ? (
            <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-3xl shadow-sm p-8 sm:p-10 text-center">
              <KeyRound className="w-10 h-10 text-[#194B73] mx-auto mb-4" aria-hidden="true" />
              <h2 className="font-serif text-3xl text-[#10324E]">
                Accedi con il tuo codice invito
              </h2>
              <p className="mt-3 text-sm text-[#4E4536] max-w-md mx-auto leading-relaxed">
                Per trovare facilmente una struttura comoda, ti consigliamo la zona del centro storico di Nicastro (Lamezia Terme), a pochi passi dalla Chiesa di San Domenico e a circa 15 minuti da Tenuta Balzano a Maida. Se hai un codice d’invito personale, inseriscilo per visualizzare eventuali dettagli dedicati al tuo invito.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="https://www.google.com/maps/search/?api=1&query=B%26B+vicino+Chiesa+di+San+Domenico+Nicastro+Lamezia+Terme"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2E4420] text-white text-sm font-semibold hover:bg-[#213217] transition-colors"
                >
                  <span>Cerca B&amp;B vicini alla Chiesa</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={openModal}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#194B73] text-white text-sm font-semibold tracking-wider uppercase hover:bg-[#10324E] transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>Inserisci codice</span>
                </button>
              </div>
            </div>
          ) : !invitation.haBnB ? (
            <div className="bg-[#FCF9F1] border border-[#CDB88E] rounded-3xl shadow-sm p-8 sm:p-10 text-center">
              <BedDouble className="w-10 h-10 text-[#6B4A08] mx-auto mb-4" aria-hidden="true" />
              <h2 className="font-serif text-3xl text-[#10324E]">
                Consigli per soggiornare vicino alla Chiesa
              </h2>
              <p className="mt-3 text-sm text-[#4E4536] max-w-md mx-auto leading-relaxed">
                Ti consigliamo volentieri di cercare un B&amp;B nel centro storico di Nicastro (Lamezia Terme), nei pressi della Chiesa di San Domenico: sarai comodissimo per la cerimonia e a circa 15 minuti in auto da Tenuta Balzano a Maida. Per consigli su misura, scrivici pure dalla pagina Contatti!
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="https://www.google.com/maps/search/?api=1&query=B%26B+vicino+Chiesa+di+San+Domenico+Nicastro+Lamezia+Terme"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2E4420] text-white text-sm font-semibold hover:bg-[#213217] transition-colors"
                >
                  <span>Cerca B&amp;B su Maps</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
                <Link
                  to="/contatti"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#194B73] text-white text-sm font-semibold hover:bg-[#10324E] transition-colors"
                >
                  <span>Vai ai Contatti</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Condizioni di soggiorno (Oro & Agrumi) */}
              <div className="bg-[#F2E3BA] border-2 border-[#C48F1A] rounded-3xl p-6 flex items-start gap-3.5">
                <Info className="w-5 h-5 text-[#6B4A08] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm text-[#10324E] leading-relaxed">
                  <p className="font-bold">
                    Pernottamento offerto dagli sposi: notte del matrimonio (9 → 10 Maggio 2027)
                  </p>
                  <p className="mt-1 text-[#4E4536]">
                    Se desiderate arrivare prima o fermarvi più giorni in Calabria, potete prolungare il soggiorno contattando direttamente la struttura assegnata (le notti extra saranno a vostro carico).
                  </p>
                  <p className="mt-1.5 text-[#194B73] font-medium">
                    Per chi arriva senza auto stiamo organizzando una navetta dalla Chiesa di San Domenico a Tenuta Balzano e, al rientro, dal ricevimento fino al B&amp;B.
                  </p>
                </div>
              </div>

              {loadingBnb ? (
                <div className="bg-[#FCF9F1] border border-[#CDB88E] rounded-3xl p-10 text-center font-serif text-xl text-[#4E4536]">
                  Recupero della struttura assegnata...
                </div>
              ) : assignedBnb ? (
                <div className="bg-[#FCF9F1] border-2 border-[#194B73] rounded-3xl shadow-sm overflow-hidden">
                  <div className="bg-[#194B73] text-[#F8F2E4] px-7 py-5 border-b-2 border-[#C48F1A] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-classical text-[11px] tracking-[0.22em] uppercase text-[#F3D27A]">
                        Struttura assegnata a {invitation.nomeVisualizzato}
                      </p>
                      <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-white">
                        {assignedBnb.nome}
                      </h2>
                    </div>
                    <BedDouble className="w-8 h-8 text-[#F3D27A] shrink-0" aria-hidden="true" />
                  </div>

                  <div className="p-7 sm:p-9 space-y-5">
                    <div className="flex items-start gap-3 text-sm text-[#1F1B14]">
                      <MapPin className="w-4 h-4 text-[#9E2118] mt-1 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">{assignedBnb.indirizzo}</p>
                        <p className="text-[#4E4536]">{assignedBnb.citta}</p>
                      </div>
                    </div>

                    {(assignedBnb.checkIn || assignedBnb.checkOut) && (
                      <div className="flex items-start gap-3 text-sm text-[#1F1B14]">
                        <Clock className="w-4 h-4 text-[#2E4420] mt-1 shrink-0" aria-hidden="true" />
                        <div className="flex flex-wrap gap-x-6 gap-y-1">
                          {assignedBnb.checkIn && (
                            <span>
                              <strong>Check-in:</strong> {assignedBnb.checkIn}
                            </span>
                          )}
                          {assignedBnb.checkOut && (
                            <span>
                              <strong>Check-out:</strong> {assignedBnb.checkOut}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {assignedBnb.telefono && (
                      <div className="flex items-center gap-3 text-sm">
                        <Phone className="w-4 h-4 text-[#6B4A08] shrink-0" aria-hidden="true" />
                        <a
                          href={`tel:${assignedBnb.telefono.replace(/[^\d+]/g, '')}`}
                          className="font-semibold text-[#194B73] hover:underline tabular-nums"
                        >
                          {assignedBnb.telefono}
                        </a>
                      </div>
                    )}

                    {assignedBnb.note && (
                      <p className="text-sm text-[#4E4536] pt-3 border-t border-[#CDB88E] leading-relaxed">
                        {assignedBnb.note}
                      </p>
                    )}

                    {invitation.noteBnb && (
                      <div className="p-4 rounded-2xl bg-[#EAF0F5] border border-[#194B73]/30 text-sm text-[#10324E]">
                        <strong className="block text-xs uppercase tracking-[0.14em] text-[#194B73] mb-1">
                          Nota per voi
                        </strong>
                        {invitation.noteBnb}
                      </div>
                    )}

                    {assignedBnb.mapsUrl && (() => {
                      try {
                        return new URL(assignedBnb.mapsUrl).protocol === 'https:';
                      } catch {
                        return false;
                      }
                    })() && (
                      <div className="pt-3">
                        <a
                          href={assignedBnb.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#194B73] text-white text-sm font-semibold hover:bg-[#10324E] transition-colors"
                        >
                          <span>Apri su Google Maps</span>
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-3xl shadow-sm p-8 sm:p-10 text-center">
                  <BedDouble className="w-11 h-11 text-[#2E4420] mx-auto mb-4" aria-hidden="true" />
                  <h2 className="font-serif text-3xl sm:text-4xl text-[#194B73]">
                    Il tuo B&amp;B ti verrà assegnato dopo la conferma
                  </h2>
                  <p className="mt-3 text-[15px] text-[#4E4536] max-w-lg mx-auto leading-relaxed">
                    Ciao <strong>{invitation.nomeVisualizzato}</strong>! Non appena confermerai la tua partecipazione, ti assegneremo la struttura riservata per la notte del 9 maggio e qui compariranno automaticamente nome, indirizzo e indicazioni.
                  </p>
                  {invitation.noteBnb && (
                    <p className="mt-4 text-xs italic text-[#6B4A08]">{invitation.noteBnb}</p>
                  )}
                  <Link
                    to="/rsvp"
                    className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2E4420] text-white text-sm font-semibold tracking-wider uppercase hover:bg-[#213217] transition-colors"
                  >
                    <span>Conferma la presenza</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}
