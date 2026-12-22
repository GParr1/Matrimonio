import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BedDouble, CheckCircle2, KeyRound, X } from 'lucide-react';
import { useInvite } from '../context/InviteContext';
import { DEMO_INVITATION, WEDDING_CONFIG } from '../config/weddingConfig';

export function InviteCodeModal() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { invitation, isModalOpen, closeModal, lookupAndActivateCode, clearInvitation } = useInvite();

  const [codeInput, setCodeInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [justUnlocked, setJustUnlocked] = useState(false);

  // Non mostrare la popup nell'area admin
  if (!isModalOpen || pathname.startsWith('/admin')) {
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setChecking(true);
    try {
      const res = await lookupAndActivateCode(codeInput);
      if (!res.ok) {
        setError(res.error || 'Codice non valido.');
        return;
      }
      setCodeInput('');
      setJustUnlocked(true);
    } finally {
      setChecking(false);
    }
  };

  const handleClose = () => {
    setJustUnlocked(false);
    setError('');
    closeModal(!invitation);
  };

  const goTo = (to: string) => {
    setJustUnlocked(false);
    closeModal(false);
    navigate(to);
  };

  const showWelcome = Boolean(invitation) && justUnlocked;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Inserisci il codice d'invito"
      className="fixed inset-0 z-50 bg-[#10324E]/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FCF9F1] border-2 border-[#C48F1A] overflow-hidden relative"
      >
        {/* Blu Ceramica Header */}
        <div className="bg-[#194B73] text-[#F8F2E4] px-7 py-6 border-b-4 border-[#C48F1A] text-center relative">
          <button
            type="button"
            aria-label="Chiudi finestra codice invito"
            onClick={handleClose}
            className="absolute top-3.5 right-3.5 p-2 text-[#F3D27A] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <p className="font-classical text-[11px] tracking-[0.24em] uppercase text-[#F3D27A]">
            {WEDDING_CONFIG.tema} · {WEDDING_CONFIG.dataTesto}
          </p>
          <h2 className="mt-1.5 font-serif text-3xl sm:text-4xl text-white">
            {showWelcome
              ? invitation?.tipo === 'singolo'
                ? 'Benvenuto'
                : 'Benvenuti'
              : 'Il tuo Invito'}
          </h2>
        </div>

        <div className="p-7 sm:p-8">
          {showWelcome && invitation ? (
            <div className="text-center">
              <CheckCircle2
                className="w-11 h-11 text-[#2E4420] mx-auto mb-3 stroke-[1.75]"
                aria-hidden="true"
              />
              <h3 className="font-serif text-3xl font-semibold text-[#194B73]">
                {invitation.nomeVisualizzato}
              </h3>
              {invitation.membri && (
                <p className="mt-1 text-xs font-medium uppercase tracking-[0.14em] text-[#6B4A08]">
                  {invitation.membri}
                </p>
              )}
              <p className="mt-4 text-sm text-[#4E4536] leading-relaxed">
                {invitation.messaggioBenvenuto ||
                  'Siamo felici di condividere con voi il nostro grande giorno il 9 Maggio 2027 tra la Chiesa di San Domenico a Lamezia Terme e Tenuta Balzano a Maida.'}
              </p>

              {invitation.haBnB && (
                <div className="mt-5 p-4 bg-[#EDF2E8] border border-[#2E4420]/40 text-left flex items-start gap-3">
                  <BedDouble className="w-5 h-5 text-[#2E4420] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs text-[#213217] leading-relaxed">
                    <strong>Ospitalità inclusa:</strong> per il vostro invito abbiamo previsto una sezione dedicata <strong>B&amp;B</strong> per la notte del matrimonio (9–10 maggio 2027).
                  </p>
                </div>
              )}

              <div className="mt-7 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => goTo('/rsvp')}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#194B73] hover:bg-[#10324E] text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                >
                  <span>Conferma la presenza</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                {invitation.haBnB && (
                  <button
                    type="button"
                    onClick={() => goTo('/bnb')}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#2E4420] hover:bg-[#213217] text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                  >
                    <BedDouble className="w-4 h-4" aria-hidden="true" />
                    <span>Apri sezione B&amp;B</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 text-xs font-semibold text-[#4E4536] hover:text-[#10324E] transition-colors cursor-pointer"
                >
                  Esplora il sito
                </button>
              </div>
            </div>
          ) : (
            <div>
              {invitation && !justUnlocked && (
                <div className="mb-5 p-4 bg-[#EAF0F5] border border-[#194B73]/30 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#194B73]">
                      Invito attivo
                    </p>
                    <p className="font-serif text-xl font-semibold text-[#10324E] truncate">
                      {invitation.nomeVisualizzato} ({invitation.codice})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      clearInvitation();
                      setError('');
                    }}
                    className="text-xs font-semibold text-[#9E2118] hover:underline shrink-0 cursor-pointer"
                  >
                    Cambia
                  </button>
                </div>
              )}

              <p className="text-sm text-[#4E4536] text-center leading-relaxed">
                Inserisci il <strong className="text-[#10324E]">codice personale</strong> presente sul tuo invito per sbloccare il messaggio di benvenuto e le informazioni dedicate a te o alla tua famiglia.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="invite-code-input"
                    className="block text-xs font-bold tracking-[0.16em] uppercase text-[#194B73] mb-1.5"
                  >
                    Codice d’invito
                  </label>
                  <div className="relative">
                    <KeyRound
                      className="w-4 h-4 text-[#6B4A08] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="invite-code-input"
                      type="text"
                      autoFocus
                      autoComplete="off"
                      maxLength={64}
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value.toUpperCase());
                        if (error) setError('');
                      }}
                      placeholder={`Es. ${DEMO_INVITATION.codice}`}
                      className="w-full pl-10 pr-4 py-3 bg-white border-2 border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-sm font-mono font-semibold tracking-wider uppercase text-[#10324E]"
                    />
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="p-3 bg-[#F9EBE8] border border-[#9E2118] text-[#9E2118] text-xs font-medium"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={checking || !codeInput.trim()}
                  className="w-full py-3 bg-[#C48F1A] hover:bg-[#D8A42E] disabled:opacity-60 text-[#10324E] text-sm font-bold tracking-wider uppercase transition-colors cursor-pointer"
                >
                  {checking ? 'Verifica in corso...' : 'Accedi al mio invito'}
                </button>
              </form>

              <div className="mt-5 p-3.5 bg-[#F2E3BA] border border-[#C48F1A]/60 text-center">
                <p className="text-[11px] text-[#4E4536]">
                  Codice d’esempio:{' '}
                  <button
                    type="button"
                    onClick={() => setCodeInput(DEMO_INVITATION.codice)}
                    className="font-mono font-bold text-[#10324E] underline underline-offset-2 cursor-pointer"
                  >
                    {DEMO_INVITATION.codice}
                  </button>
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="mt-4 w-full py-2 text-xs font-medium text-[#4E4536] hover:text-[#10324E] transition-colors cursor-pointer"
              >
                Continua senza codice
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
