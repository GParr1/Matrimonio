// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db: unknown, col: string, id: string) => ({ col, id })),
  getDoc: vi.fn(async () => ({ exists: () => false, id: '', data: () => ({}) })),
}));

vi.mock('../lib/firebase', () => ({
  db: {},
}));

import { InviteProvider, normalizeInviteCode, useInvite } from '../context/InviteContext';

describe('src/context/InviteContext.tsx', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('lancia errore se useInvite viene usato fuori da InviteProvider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useInvite())).toThrow(/InviteProvider/);
    spy.mockRestore();
  });

  it('normalizza codici invito correttamente', () => {
    expect(normalizeInviteCode('  fam rossi 27!! ')).toBe('FAM-ROSSI-27');
  });

  it('apre la popup senza codice salvato, sblocca il codice demo, registra RSVP locale e resetta', async () => {
    const { result } = renderHook(() => useInvite(), {
      wrapper: ({ children }) => <InviteProvider>{children}</InviteProvider>,
    });

    await waitFor(() => {
      expect(result.current.isModalOpen).toBe(true);
    });

    // Codice troppo corto
    let res = await result.current.lookupAndActivateCode('ab');
    expect(res.ok).toBe(false);

    // Codice sconosciuto
    res = await result.current.lookupAndActivateCode('NO-EXIST-99');
    expect(res.ok).toBe(false);

    // Codice demo valido
    await act(async () => {
      res = await result.current.lookupAndActivateCode('fam-rossi27');
    });
    expect(res.ok).toBe(true);
    expect(result.current.invitation?.codice).toBe('FAM-ROSSI27');
    expect(window.localStorage.getItem('echi_invite_code_v1')).toBe('FAM-ROSSI27');

    // Registra RSVP locale
    act(() => {
      result.current.recordLocalRsvp({
        codiceInvito: 'FAM-ROSSI27',
        partecipa: 'si',
        nomeReferente: 'Marco Rossi',
        numeroPartecipanti: 3,
      });
    });
    expect(result.current.localRsvp?.partecipa).toBe('si');
    expect(result.current.localRsvp?.numeroPartecipanti).toBe(3);

    // Chiudi modal con skip e riapri
    act(() => {
      result.current.closeModal(true);
    });
    expect(result.current.isModalOpen).toBe(false);
    expect(window.sessionStorage.getItem('echi_invite_skipped_v1')).toBe('1');

    act(() => {
      result.current.openModal();
    });
    expect(result.current.isModalOpen).toBe(true);

    // Clear invitation
    act(() => {
      result.current.clearInvitation();
    });
    expect(result.current.invitation).toBeNull();
    expect(result.current.localRsvp).toBeNull();
  });

  it('renderizza correttamente i figli dentro InviteProvider', () => {
    render(
      <InviteProvider>
        <div>Contenuto protetto</div>
      </InviteProvider>
    );
    expect(screen.getByText('Contenuto protetto')).toBeInTheDocument();
  });
});
