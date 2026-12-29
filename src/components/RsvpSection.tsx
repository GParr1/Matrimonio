import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CheckCircle2,
  KeyRound,
  Loader2,
  Minus,
  Plus,
  Users,
  Utensils,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { useInvite } from '../context/InviteContext';
import { LoadingOverlay } from './LoadingSpinner';
import {
  scrollToFirstError,
  validateEmail,
  validatePhone,
  validateRequiredText,
} from '../utils/formValidation';
import type {
  AttendanceStatus,
  DietaryPreference,
  Invitation,
  RsvpPayload,
} from '../types/wedding';

type GuestMenuChoice =
  | 'pesce'
  | 'carne'
  | 'vegetariano'
  | 'vegano'
  | 'senza_glutine'
  | 'menu_bambino';

const GUEST_MENU_OPTIONS: Array<{ value: GuestMenuChoice; label: string }> = [
  { value: 'pesce', label: 'Pesce' },
  { value: 'carne', label: 'Carne' },
  { value: 'vegetariano', label: 'Vegetariano' },
  { value: 'vegano', label: 'Vegano' },
  { value: 'senza_glutine', label: 'Senza glutine' },
  { value: 'menu_bambino', label: 'Menu bambino' },
];

const GUEST_MENU_LABELS: Record<GuestMenuChoice, string> = {
  pesce: 'Pesce',
  carne: 'Carne',
  vegetariano: 'Vegetariano',
  vegano: 'Vegano',
  senza_glutine: 'Senza glutine',
  menu_bambino: 'Menu bambino',
};

interface ParticipantDetail {
  id: string;
  nome: string;
  tipo: 'adulto' | 'bambino';
  eta: string;
  menu: GuestMenuChoice;
  allergie: string;
}

function parseMemberNames(invitation: Invitation): string[] {
  const raw = (invitation.membri || '').trim();
  if (!raw) return [invitation.nomeVisualizzato];
  const parts = raw
    .split(/,|\be\b|&|;/i)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [invitation.nomeVisualizzato];
}

function buildParticipantsList(
  adultiCount: number,
  bambiniCount: number,
  previous: ParticipantDetail[],
  seedNames: string[]
): ParticipantDetail[] {
  const prevAdults = previous.filter((p) => p.tipo === 'adulto');
  const prevKids = previous.filter((p) => p.tipo === 'bambino');
  const list: ParticipantDetail[] = [];

  for (let i = 0; i < adultiCount; i++) {
    const existing = prevAdults[i];
    list.push({
      id: `a-${i}`,
      nome: existing?.nome ?? seedNames[i] ?? '',
      tipo: 'adulto',
      eta: '',
      menu: existing?.menu ?? 'pesce',
      allergie: existing?.allergie ?? '',
    });
  }

  for (let i = 0; i < bambiniCount; i++) {
    const existing = prevKids[i];
    list.push({
      id: `b-${i}`,
      nome: existing?.nome ?? seedNames[adultiCount + i] ?? '',
      tipo: 'bambino',
      eta: existing?.eta ?? '',
      menu: existing?.menu ?? 'menu_bambino',
      allergie: existing?.allergie ?? '',
    });
  }

  return list;
}

function mapMenuToFirestorePreference(menu: GuestMenuChoice | undefined): DietaryPreference {
  if (!menu || menu === 'carne') return 'nessuna';
  return menu;
}

function formatParticipantsSummary(participants: ParticipantDetail[]): string {
  return participants
    .map((p, idx) => {
      const label =
        p.nome.trim() || (p.tipo === 'bambino' ? `Bambino ${idx + 1}` : `Invitato ${idx + 1}`);
      const role =
        p.tipo === 'bambino'
          ? p.eta.trim()
            ? `Bambino ${p.eta.trim()}`
            : 'Bambino'
          : 'Adulto';
      return `${label} (${role} · ${GUEST_MENU_LABELS[p.menu]})`;
    })
    .join('; ')
    .slice(0, 600);
}

function formatAllergiesSummary(participants: ParticipantDetail[]): string {
  return participants
    .filter((p) => p.allergie.trim().length > 0)
    .map((p, idx) => {
      const label =
        p.nome.trim() || (p.tipo === 'bambino' ? `Bambino ${idx + 1}` : `Invitato ${idx + 1}`);
      return `${label}: ${p.allergie.trim()}`;
    })
    .join('; ')
    .slice(0, 400);
}

function RsvpWizard({ invitation }: { invitation: Invitation }) {
  const { recordLocalRsvp } = useInvite();
  const seedNames = useMemo(() => parseMemberNames(invitation), [invitation]);
  const initialAdults = Math.min(
    15,
    Math.max(
      1,
      invitation.adulti && invitation.adulti > 0
        ? invitation.adulti
        : Math.max(1, (invitation.numeroOspitiStimati || 1) - (invitation.bambini || 0))
    )
  );
  const initialKids = Math.min(
    10,
    Math.max(0, Math.min(15 - initialAdults, invitation.bambini || 0))
  );

  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [partecipa, setPartecipa] = useState<AttendanceStatus>('si');
  const [nomeReferente, setNomeReferente] = useState(invitation.nomeVisualizzato);
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState(invitation.telefono || '');
  const [adulti, setAdulti] = useState(initialAdults);
  const [bambini, setBambini] = useState(initialKids);
  const [participants, setParticipants] = useState<ParticipantDetail[]>(() =>
    buildParticipantsList(initialAdults, initialKids, [], seedNames)
  );
  const [messaggio, setMessaggio] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const totalGuests = adulti + bambini;

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const updateCounts = (nextAdults: number, nextKids: number) => {
    const safeAdults = Math.min(15, Math.max(1, nextAdults));
    const maxKidsForAdults = Math.min(10, Math.max(0, 15 - safeAdults));
    const safeKids = Math.min(maxKidsForAdults, Math.max(0, nextKids));
    setAdulti(safeAdults);
    setBambini(safeKids);
    setParticipants((prev) => buildParticipantsList(safeAdults, safeKids, prev, seedNames));
  };

  const updateParticipant = (id: string, patch: Partial<ParticipantDetail>) => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
    if (patch.nome !== undefined) clearFieldError(`participant-${id}`);
  };

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    const nameErr = validateRequiredText(nomeReferente, 'Nome referente / Famiglia', 2);
    if (nameErr) errors.nomeReferente = nameErr;

    const emailErr = validateEmail(email, false);
    if (emailErr) errors.email = emailErr;

    const phoneErr = validatePhone(telefono, false);
    if (phoneErr) errors.telefono = phoneErr;

    if (partecipa === 'si' && (totalGuests < 1 || totalGuests > 15)) {
      errors.totalGuests = 'Puoi confermare da 1 fino a un massimo di 15 partecipanti totali.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setErrorMessage('Controlla i campi evidenziati prima di proseguire.');
      scrollToFirstError(formRef.current);
      return false;
    }
    return true;
  };

  const validateStep2 = (list: ParticipantDetail[]): boolean => {
    const errors: Record<string, string> = {};
    for (const p of list) {
      const label = p.tipo === 'bambino' ? 'Nome bambino' : 'Nome invitato';
      const err = validateRequiredText(p.nome, label, 2);
      if (err) errors[`participant-${p.id}`] = err;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setErrorMessage('Inserisci il nome per ogni partecipante prima di procedere.');
      scrollToFirstError(formRef.current);
      return false;
    }
    return true;
  };

  const handleNextFromStep1 = () => {
    setErrorMessage('');
    if (!validateStep1()) return;
    if (partecipa === 'si') {
      setParticipants((prev) => buildParticipantsList(adulti, bambini, prev, seedNames));
      setStep(2);
    } else {
      setStep(3);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextFromStep2 = () => {
    setErrorMessage('');
    if (!validateStep2(participants)) return;
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const step1Errors: Record<string, string> = {};
    const nameErr = validateRequiredText(nomeReferente, 'Nome referente / Famiglia', 2);
    if (nameErr) step1Errors.nomeReferente = nameErr;
    const emailErr = validateEmail(email, false);
    if (emailErr) step1Errors.email = emailErr;
    const phoneErr = validatePhone(telefono, false);
    if (phoneErr) step1Errors.telefono = phoneErr;

    if (Object.keys(step1Errors).length > 0) {
      setFieldErrors(step1Errors);
      setErrorMessage('Controlla i campi obbligatori o non validi.');
      setStep(1);
      scrollToFirstError(formRef.current);
      return;
    }

    if (partecipa === 'si' && !validateStep2(participants)) {
      setStep(2);
      scrollToFirstError(formRef.current);
      return;
    }

    const trimmedName = nomeReferente.trim();
    setFieldErrors({});
    setSubmitting(true);
    try {
      const accompagnatoriStr =
        partecipa === 'si' ? formatParticipantsSummary(participants) : '';
      const allergieStr =
        partecipa === 'si' ? formatAllergiesSummary(participants) : '';

      const payload: RsvpPayload = {
        nome: trimmedName.slice(0, 140),
        email: email.trim().slice(0, 160),
        telefono: telefono.trim().slice(0, 40),
        partecipa,
        numeroPartecipanti: partecipa === 'si' ? Math.min(15, Math.max(1, totalGuests)) : 0,
        accompagnatori: accompagnatoriStr,
        bambini: partecipa === 'si' ? Math.min(10, Math.max(0, bambini)) : 0,
        preferenzeAlimentari:
          partecipa === 'si'
            ? mapMenuToFirestorePreference(participants[0]?.menu)
            : 'nessuna',
        allergie: allergieStr,
        messaggio: messaggio.trim().slice(0, 1000),
        tavoloId: '',
        codiceInvito: invitation.codice,
        dataInvio: new Date().toISOString(),
      };

      await addDoc(collection(db, 'rsvps'), payload);
      recordLocalRsvp({
        codiceInvito: invitation.codice,
        partecipa,
        nomeReferente: trimmedName,
        numeroPartecipanti: payload.numeroPartecipanti,
      });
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
    setStep(1);
    setPartecipa('si');
    setNomeReferente(invitation.nomeVisualizzato);
    setEmail('');
    setTelefono(invitation.telefono || '');
    setAdulti(initialAdults);
    setBambini(initialKids);
    setParticipants(buildParticipantsList(initialAdults, initialKids, [], seedNames));
    setMessaggio('');
    setSubmitted(false);
    setErrorMessage('');
    setFieldErrors({});
  };

  if (submitted) {
    return (
      <div className="text-center py-8">
        <CheckCircle2
          className="w-12 h-12 text-[#2E4420] mx-auto mb-5 stroke-[1.7]"
          aria-hidden="true"
        />
        <h2 className="font-serif text-3xl sm:text-4xl text-[#194B73]">
          {partecipa === 'si'
            ? 'Grazie di cuore, vi aspettiamo!'
            : 'Grazie per averci avvisato'}
        </h2>
        <p className="mt-4 text-[15px] text-[#4E4536] max-w-md mx-auto leading-relaxed">
          {partecipa === 'si'
            ? `La conferma di ${nomeReferente} (${totalGuests} ${totalGuests === 1 ? 'partecipante' : 'partecipanti'}) per il 9 maggio 2027 è stata registrata correttamente con tutte le scelte menu e allergie.`
            : 'Ci dispiace molto che non potrete esserci, ma porteremo il vostro pensiero con noi il 9 maggio.'}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {partecipa === 'si' && invitation.haBnB && (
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
            Modifica / nuova risposta
          </button>
        </div>
      </div>
    );
  }

  const stepsMeta =
    partecipa === 'si'
      ? [
          { num: 1 as const, label: 'Presenza' },
          { num: 2 as const, label: 'Menu & Allergie' },
          { num: 3 as const, label: 'Riepilogo' },
        ]
      : [
          { num: 1 as const, label: 'Presenza' },
          { num: 3 as const, label: 'Messaggio' },
        ];

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Badge invito attivo */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#CDB88E]/70">
        <div className="text-xs text-[#4E4536]">
          Invito attivo:{' '}
          <strong className="text-[#10324E]">{invitation.nomeVisualizzato}</strong>
        </div>
        <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#EAF0F5] text-[#194B73]">
          {invitation.codice}
        </span>
      </div>

      {/* Indicatore step (allineato sia su mobile che su desktop) */}
      <nav
        aria-label="Fasi conferma presenza"
        className={`relative grid ${stepsMeta.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-2 pt-1`}
      >
        {stepsMeta.map((s, idx) => {
          const isCurrent = step === s.num;
          const isDone =
            (step === 2 && s.num === 1) ||
            (step === 3 && s.num !== 3);
          return (
            <div key={s.num} className="relative flex flex-col items-center text-center gap-1.5 min-w-0">
              {idx < stepsMeta.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-4 left-1/2 w-full h-[2px] ${
                    isDone ? 'bg-[#2E4420]' : 'bg-[#CDB88E]'
                  }`}
                />
              )}
              <span
                className={`relative z-10 w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center border-2 transition-colors shrink-0 ${
                  isCurrent
                    ? 'bg-[#194B73] border-[#194B73] text-white shadow-sm'
                    : isDone
                      ? 'bg-[#2E4420] border-[#2E4420] text-white'
                      : 'bg-white border-[#CDB88E] text-[#4E4536]'
                }`}
              >
                {isDone ? '✓' : idx + 1}
              </span>
              <span
                className={`text-[11px] sm:text-xs leading-tight font-semibold px-1 ${
                  isCurrent ? 'text-[#10324E]' : isDone ? 'text-[#2E4420]' : 'text-[#4E4536]'
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </nav>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-2xl bg-[#F9EBE8] border border-[#9E2118] text-[#9E2118] text-sm font-medium"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* STEP 1: Presenza, contatti e numero invitati */}
      {step === 1 && (
        <div className="space-y-6">
          <fieldset>
            <legend className="text-xs font-bold tracking-[0.16em] uppercase text-[#194B73] mb-3">
              Parteciperete al matrimonio?
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPartecipa('si')}
                className={`py-3.5 px-4 rounded-2xl text-sm font-semibold border-2 transition-colors cursor-pointer ${
                  partecipa === 'si'
                    ? 'bg-[#2E4420] border-[#2E4420] text-white'
                    : 'bg-white border-[#CDB88E] text-[#1F1B14] hover:border-[#2E4420]'
                }`}
              >
                Sì, parteciperemo con gioia
              </button>
              <button
                type="button"
                onClick={() => setPartecipa('no')}
                className={`py-3.5 px-4 rounded-2xl text-sm font-semibold border-2 transition-colors cursor-pointer ${
                  partecipa === 'no'
                    ? 'bg-[#9E2118] border-[#9E2118] text-white'
                    : 'bg-white border-[#CDB88E] text-[#1F1B14] hover:border-[#9E2118]'
                }`}
              >
                Purtroppo non potremo esserci
              </button>
            </div>
          </fieldset>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label
                htmlFor="rsvp-nome"
                className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
              >
                Nome referente / Famiglia *
              </label>
              <input
                id="rsvp-nome"
                type="text"
                required
                maxLength={140}
                aria-invalid={Boolean(fieldErrors.nomeReferente)}
                value={nomeReferente}
                onChange={(e) => {
                  setNomeReferente(e.target.value);
                  clearFieldError('nomeReferente');
                }}
                placeholder="Es. Marco Bianchi"
                className={`w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border text-sm text-[#1F1B14] focus:outline-none transition-colors ${
                  fieldErrors.nomeReferente
                    ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                    : 'border-[#CDB88E] focus:border-[#2E4420]'
                }`}
              />
              {fieldErrors.nomeReferente && (
                <p data-field-error="true" role="alert" className="mt-1.5 text-xs font-medium text-[#9E2118]">
                  {fieldErrors.nomeReferente}
                </p>
              )}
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
                aria-invalid={Boolean(fieldErrors.email)}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="nome@esempio.it"
                className={`w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border text-sm text-[#1F1B14] focus:outline-none transition-colors ${
                  fieldErrors.email
                    ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                    : 'border-[#CDB88E] focus:border-[#2E4420]'
                }`}
              />
              {fieldErrors.email && (
                <p data-field-error="true" role="alert" className="mt-1.5 text-xs font-medium text-[#9E2118]">
                  {fieldErrors.email}
                </p>
              )}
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
                aria-invalid={Boolean(fieldErrors.telefono)}
                value={telefono}
                onChange={(e) => {
                  setTelefono(e.target.value);
                  clearFieldError('telefono');
                }}
                placeholder="+39 340 123 4567"
                className={`w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border text-sm text-[#1F1B14] focus:outline-none transition-colors ${
                  fieldErrors.telefono
                    ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                    : 'border-[#CDB88E] focus:border-[#2E4420]'
                }`}
              />
              {fieldErrors.telefono && (
                <p data-field-error="true" role="alert" className="mt-1.5 text-xs font-medium text-[#9E2118]">
                  {fieldErrors.telefono}
                </p>
              )}
            </div>
          </div>

          {partecipa === 'si' && (
            <div className="pt-4 border-t border-[#CDB88E]/70 space-y-4">
              <p className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] uppercase text-[#194B73]">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>Quanti sarete in totale? (max 15)</span>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#10324E]">Adulti</p>
                    <p className="text-[11px] text-[#4E4536]">Da 12 anni in su</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Riduci numero adulti"
                      onClick={() => updateCounts(adulti - 1, bambini)}
                      disabled={adulti <= 1}
                      className="w-9 h-9 rounded-full bg-white border border-[#CDB88E] flex items-center justify-center text-[#10324E] disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-7 text-center font-serif text-2xl font-semibold text-[#10324E] tabular-nums">
                      {adulti}
                    </span>
                    <button
                      type="button"
                      aria-label="Aumenta numero adulti"
                      onClick={() => updateCounts(adulti + 1, bambini)}
                      disabled={totalGuests >= 15}
                      className="w-9 h-9 rounded-full bg-white border border-[#CDB88E] flex items-center justify-center text-[#10324E] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#10324E]">Bambini</p>
                    <p className="text-[11px] text-[#4E4536]">Sotto i 12 anni</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Riduci numero bambini"
                      onClick={() => updateCounts(adulti, bambini - 1)}
                      disabled={bambini <= 0}
                      className="w-9 h-9 rounded-full bg-white border border-[#CDB88E] flex items-center justify-center text-[#10324E] disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-7 text-center font-serif text-2xl font-semibold text-[#10324E] tabular-nums">
                      {bambini}
                    </span>
                    <button
                      type="button"
                      aria-label="Aumenta numero bambini"
                      onClick={() => updateCounts(adulti, bambini + 1)}
                      disabled={totalGuests >= 15 || bambini >= 10}
                      className="w-9 h-9 rounded-full bg-white border border-[#CDB88E] flex items-center justify-center text-[#10324E] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              <p className="text-xs text-[#4E4536] text-center">
                Nel prossimo passaggio sceglierai nome, menu e allergie per ognuno dei{' '}
                <strong className="text-[#10324E]">{totalGuests} partecipanti</strong>.
              </p>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={handleNextFromStep1}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
            >
              <span>{partecipa === 'si' ? 'Scegli menu e allergie' : 'Continua'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Schede dedicate per ogni singolo invitato e bambino */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="text-center">
            <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] uppercase text-[#194B73]">
              <Utensils className="w-4 h-4" aria-hidden="true" />
              <span>Preferenze individuali</span>
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#4E4536]">
              Indica il nome, il menu scelto ed eventuali allergie per ciascun partecipante.
            </p>
          </div>

          <div className="space-y-4">
            {participants.map((p, idx) => {
              const title =
                p.tipo === 'bambino'
                  ? `Bambino ${idx - adulti + 1}`
                  : `Invitato ${idx + 1}`;
              return (
                <div
                  key={p.id}
                  className={`p-5 rounded-2xl border space-y-4 ${
                    p.tipo === 'bambino'
                      ? 'bg-[#EDF4E8] border-[#2E4420]/35'
                      : 'bg-[#F8F2E4] border-[#CDB88E]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-serif text-xl font-semibold text-[#10324E]">
                      {title}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        p.tipo === 'bambino'
                          ? 'bg-[#2E4420] text-white'
                          : 'bg-[#194B73] text-white'
                      }`}
                    >
                      {p.tipo === 'bambino' ? 'Bambino (< 12 anni)' : 'Adulto'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className={p.tipo === 'bambino' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                      <label
                        htmlFor={`guest-name-${p.id}`}
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1"
                      >
                        Nome e Cognome *
                      </label>
                      <input
                        id={`guest-name-${p.id}`}
                        type="text"
                        required
                        maxLength={80}
                        aria-invalid={Boolean(fieldErrors[`participant-${p.id}`])}
                        value={p.nome}
                        onChange={(e) => updateParticipant(p.id, { nome: e.target.value })}
                        placeholder={
                          p.tipo === 'bambino' ? 'Es. Sofia Rossi' : 'Es. Marco Rossi'
                        }
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-white border focus:outline-none text-sm text-[#1F1B14] ${
                          fieldErrors[`participant-${p.id}`]
                            ? 'border-[#9E2118] bg-[#FDF4F3] focus:border-[#9E2118]'
                            : 'border-[#CDB88E] focus:border-[#194B73]'
                        }`}
                      />
                      {fieldErrors[`participant-${p.id}`] && (
                        <p data-field-error="true" role="alert" className="mt-1 text-xs font-medium text-[#9E2118]">
                          {fieldErrors[`participant-${p.id}`]}
                        </p>
                      )}
                    </div>

                    {p.tipo === 'bambino' && (
                      <div>
                        <label
                          htmlFor={`guest-age-${p.id}`}
                          className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1"
                        >
                          Età (opzionale)
                        </label>
                        <input
                          id={`guest-age-${p.id}`}
                          type="text"
                          maxLength={12}
                          value={p.eta}
                          onChange={(e) => updateParticipant(p.id, { eta: e.target.value })}
                          placeholder="Es. 6 anni"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-sm text-[#1F1B14]"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-2">
                      Scelta menu
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {GUEST_MENU_OPTIONS.map((opt) => {
                        const isSelected = p.menu === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateParticipant(p.id, { menu: opt.value })}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#194B73] border-[#194B73] text-white'
                                : 'bg-white border-[#CDB88E] text-[#10324E] hover:border-[#194B73]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`guest-allergy-${p.id}`}
                      className="block text-[11px] font-semibold uppercase tracking-wider text-[#4E4536] mb-1"
                    >
                      Allergie o intolleranze (opzionale)
                    </label>
                    <input
                      id={`guest-allergy-${p.id}`}
                      type="text"
                      maxLength={120}
                      value={p.allergie}
                      onChange={(e) => updateParticipant(p.id, { allergie: e.target.value })}
                      placeholder="Es. Celiachia, frutta a guscio, lattosio..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CDB88E] focus:border-[#194B73] focus:outline-none text-sm text-[#1F1B14]"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setErrorMessage('');
                setStep(1);
              }}
              className="sm:w-auto px-6 py-3 rounded-full border border-[#CDB88E] bg-white hover:bg-[#EAF0F5] text-[#10324E] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Indietro</span>
            </button>
            <button
              type="button"
              onClick={handleNextFromStep2}
              className="flex-1 py-3 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white text-sm font-semibold tracking-wider uppercase inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Vai al riepilogo</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Riepilogo e messaggio */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#CDB88E]/60">
              <p className="text-xs font-bold uppercase tracking-wider text-[#194B73]">
                Riepilogo della conferma
              </p>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  partecipa === 'si'
                    ? 'bg-[#2E4420] text-white'
                    : 'bg-[#9E2118] text-white'
                }`}
              >
                {partecipa === 'si' ? `Presenti (${totalGuests})` : 'Assenti'}
              </span>
            </div>

            <p className="text-sm text-[#1F1B14]">
              <strong>Referente:</strong> {nomeReferente}
            </p>

            {partecipa === 'si' && (
              <ul className="space-y-2 pt-1">
                {participants.map((p, idx) => (
                  <li
                    key={p.id}
                    className="text-xs sm:text-sm bg-white border border-[#CDB88E]/70 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                  >
                    <div>
                      <strong className="text-[#10324E]">
                        {p.nome.trim() || `Invitato ${idx + 1}`}
                      </strong>
                      <span className="text-[#4E4536] ml-1.5 text-xs">
                        ({p.tipo === 'bambino' ? (p.eta.trim() ? `Bambino · ${p.eta.trim()}` : 'Bambino') : 'Adulto'})
                      </span>
                      {p.allergie.trim() && (
                        <span className="block text-[11px] text-[#9E2118] font-medium mt-0.5">
                          Allergie: {p.allergie.trim()}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-[#194B73] bg-[#EAF0F5] px-2.5 py-1 rounded-full self-start sm:self-center">
                      {GUEST_MENU_LABELS[p.menu]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label
              htmlFor="rsvp-messaggio"
              className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4E4536] mb-2"
            >
              Un messaggio per gli sposi (opzionale)
            </label>
            <textarea
              id="rsvp-messaggio"
              rows={3}
              maxLength={1000}
              value={messaggio}
              onChange={(e) => setMessaggio(e.target.value)}
              placeholder="Lasciateci un augurio, un consiglio per la festa o la vostra canzone del cuore..."
              className="w-full px-4 py-3 rounded-2xl bg-[#F8F2E4] border border-[#CDB88E] text-sm text-[#1F1B14] focus:border-[#2E4420] focus:outline-none transition-colors resize-none"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep(partecipa === 'si' ? 2 : 1)}
              className="sm:w-auto px-6 py-3 rounded-full border border-[#CDB88E] bg-white hover:bg-[#EAF0F5] text-[#10324E] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Indietro</span>
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#2E4420] hover:bg-[#213217] disabled:opacity-70 text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Invio in corso...' : 'Conferma e invia'}</span>
            </button>
          </div>
        </div>
      )}

      {submitting && (
        <LoadingOverlay
          message="Salvataggio risposta..."
          submessage="Stiamo registrando la tua conferma, attendi un istante."
        />
      )}
    </form>
  );
}

export function RsvpSection() {
  const { invitation, openModal } = useInvite();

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
          <div className="greek-meander-border w-64 sm:w-80 md:w-[26rem] max-w-full mx-auto my-5" aria-hidden="true" />
          <p className="text-[15px] text-[#F8F2E4]/95 leading-relaxed">
            La tua conferma ci aiuta a preparare ogni dettaglio della tavola e dell’accoglienza a Tenuta Balzano nel modo più curato possibile.
          </p>
        </div>
      </div>

      <div className="py-16 md:py-20 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="bg-[#FCF9F1] border-2 border-[#C48F1A] rounded-3xl shadow-sm p-6 sm:p-11">
            {!invitation ? (
              <div className="text-center py-8 sm:py-10">
                <KeyRound className="w-11 h-11 text-[#194B73] mx-auto mb-4" aria-hidden="true" />
                <h2 className="font-serif text-3xl sm:text-4xl text-[#10324E]">
                  Sezione riservata agli invitati
                </h2>
                <p className="mt-3 text-sm sm:text-[15px] text-[#4E4536] max-w-md mx-auto leading-relaxed">
                  Inserisci il tuo codice d’invito personale per confermare la presenza e scegliere il menu ed eventuali allergie per ogni partecipante.
                </p>
                <button
                  type="button"
                  onClick={openModal}
                  className="mt-7 inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#194B73] hover:bg-[#10324E] text-white text-sm font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>Inserisci codice invito</span>
                </button>
              </div>
            ) : (
              <RsvpWizard key={invitation.codice} invitation={invitation} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
