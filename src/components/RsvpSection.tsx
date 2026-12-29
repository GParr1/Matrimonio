import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection } from 'firebase/firestore';
import { CheckCircle2, AlertCircle, BedDouble } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DIETARY_LABELS, WEDDING_CONFIG } from '../config/weddingConfig';
import { useInvite } from '../context/InviteContext';
import type { AttendanceStatus, DietaryPreference, RsvpPayload } from '../types/wedding';

const INITIAL_FORM = {
  nome: '',
  email: '',
  telefono: '',
  partecipa: 'si' as AttendanceStatus,
  numeroPartecipanti: 1,
  accompagnatori: '',
  bambini: 0,
  preferenzeAlimentari: 'nessuna' as DietaryPreference,
  allergie: '',
  messaggio: '',
};

export function RsvpSection() {
  const { invitation } = useInvite();
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!invitation) return;
    setForm((prev) => ({
      ...prev,
      nome: prev.nome || invitation.nomeVisualizzato,
      telefono: prev.telefono || invitation.telefono || '',
      accompagnatori: prev.accompagnatori || invitation.membri || '',
      numeroPartecipanti:
        prev.numeroPartecipanti === 1 && invitation.numeroOspitiStimati
          ? invitation.numeroOspitiStimati
          : prev.numeroPartecipanti,
    }));
  }, [invitation]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedName = form.nome.trim();
    if (trimmedName.length < 2) {
      setErrorMessage('Inserisci il tuo nome e cognome.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: RsvpPayload = {
        nome: trimmedName.slice(0, 140),
        email: form.email.trim().slice(0, 160),
        telefono: form.telefono.trim().slice(0, 40),
        partecipa: form.partecipa,
        numeroPartecipanti:
          form.partecipa === 'si' ? Math.min(15, Math.max(1, Number(form.numeroPartecipanti) || 1)) : 0,
        accompagnatori: form.partecipa === 'si' ? form.accompagnatori.trim().slice(0, 600) : '',
        bambini: form.partecipa === 'si' ? Math.min(10, Math.max(0, Number(form.bambini) || 0)) : 0,
        preferenzeAlimentari: form.partecipa === 'si' ? form.preferenzeAlimentari : 'nessuna',
        allergie: form.partecipa === 'si' ? form.allergie.trim().slice(0, 400) : '',
        messaggio: form.messaggio.trim().slice(0, 1000),
        tavoloId: '',
        codiceInvito: invitation?.codice || '',
        dataInvio: new Date().toISOString(),
      };

      await addDoc(collection(db, 'rsvps'), payload);
      setSubmitted(true);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'rsvps');
      } catch {
        setErrorMessage(
          'Non siamo riusciti a salvare la tua risposta in questo momento. Riprova tra qualche istante o contattaci direttamente.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setSubmitted(false);
    setErrorMessage('');
  };

  return (
    <section id="rsvp" className="bg-[#F8F2E4]">
      {/* Verde Ulivo Header Band */}
      <div className="bg-[#2E4420] text-[#F8F2E4] py-16 md:py-20 px-6 border-b-4 border-[#C48F1A]">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-classical text-xs tracking-[0.26em] uppercase text-[#F3D27A] mb-3">
            Rispondi entro il {WEDDING_CONFIG.scadenzaRsvp}
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-white">
            Conferma la tua Presenza
          </h1>
          <div className="greek-meander-border w-40 mx-auto my-5" aria-hidden="true" />
          <p className="text-[15px] text-[#F8F2E4]/95 leading-relaxed">
            La tua conferma ci aiuta a preparare ogni dettaglio della tavola e dell’accoglienza a Tenuta Balzano nel modo più curato possibile.
          </p>
        </div>
      </div>

      <div className="py-16 md:py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-3xl shadow-sm p-7 sm:p-12">
            {submitted ? (
              <div className="text-center py-8">
                <CheckCircle2
                  className="w-12 h-12 text-[#2E4420] mx-auto mb-5 stroke-[1.7]"
                  aria-hidden="true"
                />
                <h2 className="font-serif text-3xl sm:text-4xl text-[#194B73]">
                  {form.partecipa === 'si'
                    ? 'Grazie di cuore, ti aspettiamo!'
                    : 'Grazie per averci avvisato'}
                </h2>
                <p className="mt-4 text-[15px] text-[#4E4536] max-w-md mx-auto leading-relaxed">
                  {form.partecipa === 'si'
                    ? `La conferma di ${form.nome} per il 9 maggio 2027 è stata registrata correttamente.`
                    : `Ci dispiace molto che non potrai esserci, ma porteremo il tuo pensiero con noi il 9 maggio.`}
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  {form.partecipa === 'si' && invitation?.haBnB && (
                    <Link
                      to="/bnb"
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#2E4420] text-white text-sm font-semibold hover:bg-[#213217] transition-colors"
                    >
                      <BedDouble className="w-4 h-4" aria-hidden="true" />
                      <span>Vedi info B&amp;B</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-6 py-2.5 rounded-full bg-[#194B73] text-white text-sm font-semibold hover:bg-[#10324E] transition-colors cursor-pointer"
                  >
                    Invia un’altra risposta
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 p-4 rounded-2xl bg-[#F9EBE8] border border-[#9E2118] text-[#9E2118] text-sm font-medium"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Presenza segmented control */}
                <fieldset>
                  <legend className="text-xs font-bold tracking-[0.16em] uppercase text-[#194B73] mb-3">
                    Parteciperai al matrimonio?
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, partecipa: 'si' }))}
                      className={`py-3.5 px-4 rounded-2xl text-sm font-semibold border-2 transition-colors cursor-pointer ${
                        form.partecipa === 'si'
                          ? 'bg-[#2E4420] border-[#2E4420] text-white'
                          : 'bg-white border-[#CDB88E] text-[#1F1B14] hover:border-[#2E4420]'
                      }`}
                    >
                      Sì, parteciperò con gioia
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, partecipa: 'no' }))}
                      className={`py-3.5 px-4 rounded-2xl text-sm font-semibold border-2 transition-colors cursor-pointer ${
                        form.partecipa === 'no'
                          ? 'bg-[#9E2118] border-[#9E2118] text-white'
                          : 'bg-white border-[#CDB88E] text-[#1F1B14] hover:border-[#9E2118]'
                      }`}
                    >
                      Purtroppo non potrò essere presente
                    </button>
                  </div>
                </fieldset>

              {/* Dati principali */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="rsvp-nome"
                    className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                  >
                    Nome e Cognome *
                  </label>
                  <input
                    id="rsvp-nome"
                    type="text"
                    required
                    maxLength={140}
                    value={form.nome}
                    onChange={(e) => setForm((prev) => ({ ...prev, nome: e.target.value }))}
                    placeholder="Es. Marco Bianchi"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] focus:border-[#2E4420] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rsvp-email"
                    className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                  >
                    Email
                  </label>
                  <input
                    id="rsvp-email"
                    type="email"
                    maxLength={160}
                    value={form.email}
                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="nome@esempio.it"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] focus:border-[#2E4420] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rsvp-telefono"
                    className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                  >
                    Telefono
                  </label>
                  <input
                    id="rsvp-telefono"
                    type="tel"
                    maxLength={40}
                    value={form.telefono}
                    onChange={(e) => setForm((prev) => ({ ...prev, telefono: e.target.value }))}
                    placeholder="+39 340 123 4567"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] focus:border-[#2E4420] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Campi aggiuntivi per chi partecipa */}
              {form.partecipa === 'si' && (
                <div className="space-y-5 pt-4 border-t border-[#CDB88E]/70">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="rsvp-num"
                        className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                      >
                        Numero totale partecipanti
                      </label>
                      <input
                        id="rsvp-num"
                        type="number"
                        min={1}
                        max={15}
                        value={form.numeroPartecipanti}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            numeroPartecipanti: Number(e.target.value),
                          }))
                        }
                        className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] tabular-nums focus:border-[#2E4420] focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rsvp-bambini"
                        className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                      >
                        Di cui bambini
                      </label>
                      <input
                        id="rsvp-bambini"
                        type="number"
                        min={0}
                        max={10}
                        value={form.bambini}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            bambini: Number(e.target.value),
                          }))
                        }
                        className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] tabular-nums focus:border-[#2E4420] focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rsvp-accompagnatori"
                      className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                    >
                      Nomi degli accompagnatori (e di eventuali bambini)
                    </label>
                    <input
                      id="rsvp-accompagnatori"
                      type="text"
                      maxLength={600}
                      value={form.accompagnatori}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, accompagnatori: e.target.value }))
                      }
                      placeholder="Es. Laura Rossi, Sofia Bianchi (6 anni)"
                      className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] focus:border-[#2E4420] focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="rsvp-dieta"
                        className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                      >
                        Preferenze alimentari
                      </label>
                      <select
                        id="rsvp-dieta"
                        value={form.preferenzeAlimentari}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            preferenzeAlimentari: e.target.value as DietaryPreference,
                          }))
                        }
                        className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] focus:border-[#2E4420] focus:outline-none transition-colors"
                      >
                        {Object.entries(DIETARY_LABELS).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="rsvp-allergie"
                        className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                      >
                        Allergie o intolleranze
                      </label>
                      <input
                        id="rsvp-allergie"
                        type="text"
                        maxLength={400}
                        value={form.allergie}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, allergie: e.target.value }))
                        }
                        placeholder="Es. Celiachia, frutta a guscio, lattosio"
                        className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] focus:border-[#2E4420] focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Messaggio */}
              <div>
                <label
                  htmlFor="rsvp-messaggio"
                  className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
                >
                  Un messaggio per gli sposi
                </label>
                <textarea
                  id="rsvp-messaggio"
                  rows={3}
                  maxLength={1000}
                  value={form.messaggio}
                  onChange={(e) => setForm((prev) => ({ ...prev, messaggio: e.target.value }))}
                  placeholder="Lasciateci un augurio, un consiglio per la festa o la vostra canzone del cuore..."
                  className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] focus:border-[#2E4420] focus:outline-none transition-colors resize-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#194B73] hover:bg-[#10324E] disabled:opacity-60 text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                >
                  {submitting ? 'Invio in corso...' : 'Invia Conferma'}
                </button>
              </div>
            </form>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}
