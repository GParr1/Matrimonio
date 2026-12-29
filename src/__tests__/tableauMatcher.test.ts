import { describe, expect, it } from 'vitest';
import {
  findAssignedTableForGuest,
  resolveTableauState,
  type LocalRsvpRecord,
} from '../utils/tableauMatcher';
import type { Invitation, WeddingTable } from '../types/wedding';

const baseInvitation: Invitation = {
  id: 'FAM-ROSSI27',
  codice: 'FAM-ROSSI27',
  nomeVisualizzato: 'Famiglia Rossi',
  tipo: 'famiglia',
  membri: 'Marco Rossi, Laura Bianchi e Sofia',
  adulti: 2,
  bambini: 1,
  haBnB: false,
  confermato: false,
  dataCreazione: '2026-12-01T10:00:00.000Z',
};

const sampleTables: WeddingTable[] = [
  {
    id: 'tbl-1',
    nome: 'Locri',
    capienza: 10,
    ordine: 1,
    invitatiDisplay: ['Famiglia Verdi + Giulia Verdi'],
  },
  {
    id: 'tbl-2',
    nome: 'Ulivo',
    capienza: 10,
    ordine: 2,
    invitatiDisplay: ['Famiglia Rossi + Marco Rossi'],
  },
];

describe('tableauMatcher', () => {
  it('returns no_code when no invitation is active', () => {
    const state = resolveTableauState({
      invitation: null,
      localRsvp: null,
      tables: sampleTables,
      isDemo: false,
    });
    expect(state).toEqual({ kind: 'no_code' });
  });

  it('returns not_confirmed when code is entered but RSVP is not confirmed', () => {
    const state = resolveTableauState({
      invitation: baseInvitation,
      localRsvp: null,
      tables: [],
      isDemo: true,
    });
    expect(state).toEqual({ kind: 'not_confirmed' });
  });

  it('returns declined when local RSVP is no', () => {
    const localRsvp: LocalRsvpRecord = {
      codiceInvito: 'FAM-ROSSI27',
      partecipa: 'no',
      nomeReferente: 'Famiglia Rossi',
      numeroPartecipanti: 0,
      updatedAt: '2026-12-20T10:00:00.000Z',
    };
    const state = resolveTableauState({
      invitation: baseInvitation,
      localRsvp,
      tables: [],
      isDemo: true,
    });
    expect(state).toEqual({ kind: 'declined' });
  });

  it('returns pending_assignment when confirmed via local RSVP and no real table matches', () => {
    const localRsvp: LocalRsvpRecord = {
      codiceInvito: 'FAM-ROSSI27',
      partecipa: 'si',
      nomeReferente: 'Marco Rossi',
      numeroPartecipanti: 3,
      updatedAt: '2026-12-20T10:00:00.000Z',
    };
    const state = resolveTableauState({
      invitation: baseInvitation,
      localRsvp,
      tables: [sampleTables[0]],
      isDemo: false,
    });
    expect(state).toEqual({
      kind: 'pending_assignment',
      nomeReferente: 'Marco Rossi',
    });
  });

  it('returns pending_assignment when invitation.confermato is true on Firestore and table is not published yet', () => {
    const state = resolveTableauState({
      invitation: { ...baseInvitation, confermato: true, confermaProvvisoria: 'si' },
      localRsvp: null,
      tables: [sampleTables[0]],
      isDemo: false,
    });
    expect(state).toEqual({
      kind: 'pending_assignment',
      nomeReferente: 'Famiglia Rossi',
    });
  });

  it('returns assigned table when a published table matches guest name or member', () => {
    const state = resolveTableauState({
      invitation: { ...baseInvitation, confermato: true },
      localRsvp: null,
      tables: sampleTables,
      isDemo: false,
    });
    expect(state.kind).toBe('assigned');
    if (state.kind === 'assigned') {
      expect(state.table.id).toBe('tbl-2');
      expect(state.table.nome).toBe('Ulivo');
    }
  });

  it('ignores demo placeholder tables when matching', () => {
    const demoTables: WeddingTable[] = [
      {
        id: 'demo-locri',
        nome: 'Locri',
        capienza: 10,
        ordine: 1,
        invitatiDisplay: ['Assegnazioni in aggiornamento dalla Dashboard'],
      },
    ];
    expect(
      resolveTableauState({
        invitation: { ...baseInvitation, confermato: true },
        localRsvp: null,
        tables: demoTables,
        isDemo: true,
      })
    ).toEqual({ kind: 'pending_assignment', nomeReferente: 'Famiglia Rossi' });

    expect(findAssignedTableForGuest(demoTables, baseInvitation)).toBeNull();
  });

  it('matches case-insensitively and ignores accents', () => {
    const inv: Invitation = {
      ...baseInvitation,
      codice: 'NIC-01',
      nomeVisualizzato: 'Niccolò D’Angelo',
      membri: 'Niccolò D’Angelo',
    };
    const tables: WeddingTable[] = [
      {
        id: 't1',
        nome: 'Bergamotto',
        capienza: 10,
        ordine: 3,
        invitatiDisplay: ['niccolo d angelo + chiara'],
      },
    ];
    expect(findAssignedTableForGuest(tables, inv)?.id).toBe('t1');
  });
});
