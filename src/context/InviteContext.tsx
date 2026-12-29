import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEMO_INVITATION } from '../config/weddingConfig';
import type { AttendanceStatus, BnbStructure, Invitation } from '../types/wedding';
import type { LocalRsvpRecord } from '../utils/tableauMatcher';

const STORAGE_KEY = 'echi_invite_code_v1';
const SKIP_KEY = 'echi_invite_skipped_v1';
const RSVP_STATUS_KEY = 'echi_rsvp_status_v1';

function readLocalRsvpMap(): Record<string, LocalRsvpRecord> {
  try {
    const raw = window.localStorage.getItem(RSVP_STATUS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, LocalRsvpRecord>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function writeLocalRsvpRecord(record: LocalRsvpRecord): void {
  try {
    const current = readLocalRsvpMap();
    const key = normalizeInviteCode(record.codiceInvito);
    if (!key) return;
    current[key] = { ...record, codiceInvito: key };
    window.localStorage.setItem(RSVP_STATUS_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

export function normalizeInviteCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 64);
}

interface InviteContextValue {
  invitation: Invitation | null;
  assignedBnb: BnbStructure | null;
  loadingBnb: boolean;
  localRsvp: LocalRsvpRecord | null;
  recordLocalRsvp: (record: {
    codiceInvito: string;
    partecipa: AttendanceStatus;
    nomeReferente: string;
    numeroPartecipanti: number;
  }) => void;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: (markSkipped?: boolean) => void;
  lookupAndActivateCode: (rawCode: string) => Promise<{ ok: boolean; error?: string; invitation?: Invitation }>;
  clearInvitation: () => void;
}

const InviteContext = createContext<InviteContextValue | null>(null);

// Import dinamico di Firebase: evita di caricare l'intero SDK e aprire connessioni
// Firestore finché un invitato non inserisce o non ha già salvato un codice invito.
async function fetchFirestoreDoc<T>(collectionName: string, docId: string): Promise<T | null> {
  const [{ doc, getDoc }, { db }] = await Promise.all([
    import('firebase/firestore'),
    import('../lib/firebase'),
  ]);
  const snap = await getDoc(doc(db, collectionName, docId));
  if (!snap.exists()) return null;
  return {
    id: snap.id,
    ...(snap.data() as Record<string, unknown>),
  } as T;
}

export function InviteProvider({ children }: { children: ReactNode }) {
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [assignedBnb, setAssignedBnb] = useState<BnbStructure | null>(null);
  const [loadingBnb, setLoadingBnb] = useState(false);
  const [localRsvp, setLocalRsvp] = useState<LocalRsvpRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Sync local RSVP status whenever the active invitation changes
  useEffect(() => {
    if (!invitation?.codice) {
      setLocalRsvp(null);
      return;
    }
    const map = readLocalRsvpMap();
    setLocalRsvp(map[normalizeInviteCode(invitation.codice)] ?? null);
  }, [invitation?.codice]);

  const recordLocalRsvp = useCallback(
    (input: {
      codiceInvito: string;
      partecipa: AttendanceStatus;
      nomeReferente: string;
      numeroPartecipanti: number;
    }) => {
      const code = normalizeInviteCode(input.codiceInvito);
      if (!code) return;
      const record: LocalRsvpRecord = {
        codiceInvito: code,
        partecipa: input.partecipa,
        nomeReferente: input.nomeReferente.trim().slice(0, 140),
        numeroPartecipanti: input.partecipa === 'si' ? Math.max(1, input.numeroPartecipanti) : 0,
        updatedAt: new Date().toISOString(),
      };
      writeLocalRsvpRecord(record);
      setLocalRsvp(record);
    },
    []
  );

  const fetchInvitationByCode = useCallback(async (code: string): Promise<Invitation | null> => {
    try {
      const found = await fetchFirestoreDoc<Invitation>('invitations', code);
      if (found) return found;
    } catch {
      // Fallback silenzioso solo per il codice dimostrativo se Firestore non contiene ancora il doc o le regole non sono pubblicate
    }
    if (code === DEMO_INVITATION.codice) {
      return DEMO_INVITATION;
    }
    return null;
  }, []);

  // Carica eventuale codice salvato all'avvio; altrimenti apre la popup di benvenuto
  useEffect(() => {
    let active = true;
    async function init() {
      let savedCode = '';
      let skipped = false;
      try {
        savedCode = window.localStorage.getItem(STORAGE_KEY) || '';
        skipped = window.sessionStorage.getItem(SKIP_KEY) === '1';
      } catch {
        // localStorage/sessionStorage non disponibili
      }

      if (savedCode) {
        const normalized = normalizeInviteCode(savedCode);
        const found = await fetchInvitationByCode(normalized);
        if (!active) return;
        if (found) {
          setInvitation(found);
          return;
        }
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
      }

      if (!skipped && active && !window.location.pathname.startsWith('/admin')) {
        setIsModalOpen(true);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [fetchInvitationByCode]);

  // Carica il singolo documento B&B solo quando l'invitato ne ha diritto e gli è stato assegnato
  useEffect(() => {
    let active = true;
    async function loadBnb() {
      if (!invitation?.haBnB || !invitation.bnbId?.trim()) {
        setAssignedBnb(null);
        return;
      }
      setLoadingBnb(true);
      try {
        const found = await fetchFirestoreDoc<BnbStructure>('bnbs', invitation.bnbId.trim());
        if (!active) return;
        setAssignedBnb(found);
      } catch {
        if (active) setAssignedBnb(null);
      } finally {
        if (active) setLoadingBnb(false);
      }
    }
    void loadBnb();
    return () => {
      active = false;
    };
  }, [invitation]);

  const lookupAndActivateCode = useCallback(
    async (rawCode: string) => {
      const code = normalizeInviteCode(rawCode);
      if (code.length < 3) {
        return { ok: false, error: 'Inserisci un codice invito valido (almeno 3 caratteri).' };
      }

      const found = await fetchInvitationByCode(code);
      if (!found) {
        return {
          ok: false,
          error: 'Codice non riconosciuto. Controlla le lettere sull’invito oppure riprova (es. demo: FAM-ROSSI27).',
        };
      }

      setInvitation(found);
      try {
        window.localStorage.setItem(STORAGE_KEY, found.codice);
        window.sessionStorage.removeItem(SKIP_KEY);
      } catch {
        // ignore
      }
      return { ok: true, invitation: found };
    },
    [fetchInvitationByCode]
  );

  const openModal = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback((markSkipped = false) => {
    setIsModalOpen(false);
    if (markSkipped) {
      try {
        window.sessionStorage.setItem(SKIP_KEY, '1');
      } catch {
        // ignore
      }
    }
  }, []);

  const clearInvitation = useCallback(() => {
    setInvitation(null);
    setAssignedBnb(null);
    setLocalRsvp(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<InviteContextValue>(
    () => ({
      invitation,
      assignedBnb,
      loadingBnb,
      localRsvp,
      recordLocalRsvp,
      isModalOpen,
      openModal,
      closeModal,
      lookupAndActivateCode,
      clearInvitation,
    }),
    [
      invitation,
      assignedBnb,
      loadingBnb,
      localRsvp,
      recordLocalRsvp,
      isModalOpen,
      openModal,
      closeModal,
      lookupAndActivateCode,
      clearInvitation,
    ]
  );

  return <InviteContext.Provider value={value}>{children}</InviteContext.Provider>;
}

export function useInvite(): InviteContextValue {
  const ctx = useContext(InviteContext);
  if (!ctx) {
    throw new Error('useInvite deve essere usato dentro InviteProvider');
  }
  return ctx;
}
