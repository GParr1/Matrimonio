import type { AttendanceStatus, Invitation, WeddingTable } from '../types/wedding';

export interface LocalRsvpRecord {
  codiceInvito: string;
  partecipa: AttendanceStatus;
  nomeReferente: string;
  numeroPartecipanti: number;
  updatedAt: string;
}

export type TableauGuestState =
  | { kind: 'no_code' }
  | { kind: 'not_confirmed' }
  | { kind: 'declined' }
  | { kind: 'pending_assignment'; nomeReferente?: string }
  | { kind: 'assigned'; table: WeddingTable };

const PLACEHOLDER_ENTRIES = new Set([
  'assegnazioni in aggiornamento dalla dashboard',
  'nomi in aggiornamento',
]);

export function normalizeMatchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractGuestSearchTerms(
  invitation: Invitation,
  localRsvp?: LocalRsvpRecord | null
): string[] {
  const candidates = new Set<string>();

  const add = (raw?: string | null) => {
    if (!raw) return;
    const norm = normalizeMatchText(raw);
    if (norm.length >= 4) {
      candidates.add(norm);
    }
  };

  add(invitation.codice);
  add(invitation.nomeVisualizzato);
  add(localRsvp?.nomeReferente);

  // Also allow matching individual full names from invitation.membri
  if (invitation.membri) {
    const parts = invitation.membri.split(/,|;|\be\b|&/i);
    for (const part of parts) {
      const norm = normalizeMatchText(part);
      // Avoid matching single short first names against unrelated guests
      if (norm.length >= 5 && (norm.includes(' ') || norm.length >= 7)) {
        candidates.add(norm);
      }
    }
  }

  return Array.from(candidates);
}

export function findAssignedTableForGuest(
  tables: WeddingTable[],
  invitation: Invitation,
  localRsvp?: LocalRsvpRecord | null
): WeddingTable | null {
  if (!tables.length) return null;

  const terms = extractGuestSearchTerms(invitation, localRsvp);
  if (terms.length === 0) return null;

  const codeNorm = normalizeMatchText(invitation.codice);

  for (const table of tables) {
    const entries = table.invitatiDisplay || [];
    for (const rawEntry of entries) {
      const entryNorm = normalizeMatchText(rawEntry);
      if (!entryNorm || PLACEHOLDER_ENTRIES.has(entryNorm)) continue;

      // Exact code match
      if (codeNorm && entryNorm.includes(codeNorm)) {
        return table;
      }

      // Check full name / display name match
      for (const term of terms) {
        if (entryNorm === term) return table;
        if (entryNorm.includes(term)) return table;
        if (term.includes(entryNorm) && entryNorm.length >= 5) return table;
      }
    }
  }

  return null;
}

export function resolveTableauState(params: {
  invitation: Invitation | null;
  localRsvp: LocalRsvpRecord | null;
  tables: WeddingTable[];
  isDemo: boolean;
}): TableauGuestState {
  const { invitation, localRsvp, tables, isDemo } = params;

  if (!invitation) {
    return { kind: 'no_code' };
  }

  const realTables = isDemo
    ? []
    : tables.filter((t) => !t.id.startsWith('demo-'));

  const assignedTable = findAssignedTableForGuest(realTables, invitation, localRsvp);
  if (assignedTable) {
    return { kind: 'assigned', table: assignedTable };
  }

  // Respect explicit RSVP choice saved on this device first, then Firestore flag
  if (localRsvp?.partecipa === 'no') {
    return { kind: 'declined' };
  }

  if (localRsvp?.partecipa === 'si') {
    return {
      kind: 'pending_assignment',
      nomeReferente: localRsvp.nomeReferente || invitation.nomeVisualizzato,
    };
  }

  if (invitation.confermato === true) {
    if (invitation.confermaProvvisoria === 'no') {
      return { kind: 'declined' };
    }
    return {
      kind: 'pending_assignment',
      nomeReferente: invitation.nomeVisualizzato,
    };
  }

  return { kind: 'not_confirmed' };
}
