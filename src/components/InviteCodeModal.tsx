import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BedDouble, CheckCircle2, KeyRound, Loader2, X } from 'lucide-react';
import { useInvite } from '../context/InviteContext';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { scrollToFirstError, validateInviteCode } from '../utils/formValidation';

export function InviteCodeModal() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { invitation, isModalOpen, closeModal, lookupAndActivateCode, clearInvitation } = useInvite();

  const [codeInput, setCodeInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [justUnlocked, setJustUnlocked] = useState(false);
  const backdropMouseDownRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const isVisible = isModalOpen && !pathname.startsWith('/admin');

  const handleClose = useCallback(() => {
    setJustUnlocked(false);
    setError('');
    closeModal(!invitation);
  }, [closeModal, invitation]);

  // Blocca lo scroll della pagina sotto e permette di chiudere con il tasto Esc
  useEffect(() => {
    if (!isVisible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isVisible, handleClose]);

  // Non mostrare la popup nell'area admin
  if (!isVisible) {
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const codeError = validateInviteCode(codeInput, true);
    if (codeError) {
      setError(codeError);
      scrollToFirstError(formRef.current);
      return;
    }

    setChecking(true);
    try {
      const res = await lookupAndActivateCode(codeInput);
      if (!res.ok) {
        setError(res.error || 'Codice non valido.');
        scrollToFirstError(formRef.current);
        return;
      }
      setCodeInput('');
      setJustUnlocked(true);
    } finally {
      setChecking(false);
    }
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
      className="fixed inset-0 z-[60] bg-[#10324E]/80 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-6"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && backdropMouseDownRef.current) {
          handleClose();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:max-w-lg bg-[#FCF9F1] border-0 sm:border-2 sm:border-[#C48F1A] rounded-none sm:rounded-3xl shadow-none sm:shadow-2xl overflow-hidden flex flex-col relative"
      >
        {/* Blu Ceramica Header */}
        <div className="bg-[#194B73] text-[#F8F2E4] px-7 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-6 sm:py-6 border-b-4 border-[#C48F1A] text-center relative shrink-0">
          <button
            type="button"
            aria-label="Chiudi finestra codice invito"
            onClick={handleClose}
            className="absolute top-[calc(0.875rem+env(safe-area-inset-top))] sm:top-3.5 right-3.5 w-9 h-9 rounded-full bg-[#10324E]/60 hover:bg-[#10324E] flex items-center justify-center text-[#F3D27A] hover:text-white transition-colors cursor-pointer"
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

        <div className="flex-1 overflow-y-auto px-6 py-7 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:p-8 flex flex-col">
          <div className="my-auto w-full">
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
                  <div className="mt-5 p-4 rounded-2xl bg-[#EDF2E8] border border-[#2E4420]/40 text-left flex items-start gap-3">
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
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#194B73] hover:bg-[#10324E] text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                  >
                    <span>Conferma la presenza</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {invitation.haBnB && (
                    <button
                      type="button"
                      onClick={() => goTo('/bnb')}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#2E4420] hover:bg-[#213217] text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                    >
                      <BedDouble className="w-4 h-4" aria-hidden="true" />
                      <span>Apri sezione B&amp;B</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-2.5 rounded-full text-xs font-semibold text-[#4E4536] hover:text-[#10324E] transition-colors cursor-pointer"
                  >
                    Esplora il sito
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {invitation && !justUnlocked && (
                  <div className="mb-5 p-4 rounded-2xl bg-[#EAF0F5] border border-[#194B73]/30 flex items-center justify-between gap-3">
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

                <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="invite-code-input"
                      className="block text-xs font-bold tracking-[0.16em] uppercase text-[#194B73] mb-1.5"
                    >
                      Codice d’invito *
                    </label>
                    <div className="relative">
                      <KeyRound
                        className="w-4 h-4 text-[#6B4A08] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="invite-code-input"
                        type="text"
                        required
                        autoFocus
                        autoComplete="off"
                        maxLength={64}
                        aria-invalid={Boolean(error)}
                        value={codeInput}
                        onChange={(e) => {
                          setCodeInput(e.target.value.toUpperCase());
                          if (error) setError('');
                        }}
                        placeholder="Es. Inserisci il codice del tuo invito"
                        className={`w-full pl-10 pr-4 py-3 rounded-2xl bg-white border-2 focus:outline-none text-sm font-mono font-semibold tracking-wider uppercase text-[#10324E] ${
                          error
                            ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                            : 'border-[#CDB88E] focus:border-[#194B73]'
                        }`}
                      />
                    </div>
                  </div>

                  {error && (
                    <p
                      data-field-error="true"
                      role="alert"
                      className="p-3 rounded-xl bg-[#F9EBE8] border border-[#9E2118] text-[#9E2118] text-xs font-medium"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={checking}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#C48F1A] hover:bg-[#D8A42E] disabled:opacity-70 text-[#10324E] text-sm font-bold tracking-wider uppercase transition-colors cursor-pointer"
                  >
                    {checking && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    <span>{checking ? 'Verifica in corso...' : 'Accedi al mio invito'}</span>
                  </button>
                </form>

                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-4 w-full py-3 rounded-2xl bg-[#F2E3BA] hover:bg-[#E8D299] border border-[#C48F1A]/70 text-xs font-bold uppercase tracking-wider text-[#10324E] transition-colors cursor-pointer"
                >
                  Continua senza codice
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
