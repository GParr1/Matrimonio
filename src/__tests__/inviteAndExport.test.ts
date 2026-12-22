import { describe, expect, it } from 'vitest';
import { normalizeInviteCode } from '../context/InviteContext';
import { isSafeHttps } from '../data/assistantReplies';

describe('normalizeInviteCode', () => {
  it('converte in maiuscolo, sostituisce spazi con trattini e rimuove caratteri non validi', () => {
    expect(normalizeInviteCode('  fam rossi27!  ')).toBe('FAM-ROSSI27');
    expect(normalizeInviteCode('abc_123-xyz')).toBe('ABC_123-XYZ');
  });

  it('limita la lunghezza massima a 64 caratteri', () => {
    const longInput = 'a'.repeat(100);
    expect(normalizeInviteCode(longInput)).toHaveLength(64);
  });
});

describe('controllo link esterni sicuri', () => {
  it('consente solo link HTTPS validi', () => {
    expect(isSafeHttps('https://drive.google.com/drive/folders/abc')).toBe(true);
    expect(isSafeHttps('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttps('')).toBe(false);
  });
});
