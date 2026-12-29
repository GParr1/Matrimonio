import { describe, expect, it } from 'vitest';
import {
  buildSmartReply,
  buildWhatsAppUrl,
  detectLanguage,
  isSafeHttps,
  sanitizeTel,
} from '../data/assistantReplies';
import type { BnbStructure, Invitation } from '../types/wedding';

const baseInvitation: Invitation = {
  id: 'FAM-TEST27',
  codice: 'FAM-TEST27',
  nomeVisualizzato: 'Famiglia Test',
  tipo: 'famiglia',
  haBnB: false,
  dataCreazione: '2026-12-01T10:00:00.000Z',
};

const sampleBnb: BnbStructure = {
  id: 'bnb-1',
  nome: 'B&B Ulivi Antichi',
  indirizzo: 'Via Roma 12',
  citta: 'Lamezia Terme (CZ)',
  telefono: '+39 0968 000001',
  checkIn: '14:00 (9 Maggio)',
  checkOut: '10:30 (10 Maggio)',
  mapsUrl: 'https://maps.google.com/?q=Lamezia+Terme',
  dataCreazione: '2026-12-01T10:00:00.000Z',
};

describe('detectLanguage', () => {
  it('rileva correttamente italiano, inglese e spagnolo', () => {
    expect(detectLanguage('Come arrivo a Lamezia Terme?')).toBe('it');
    expect(detectLanguage('How do I get to Lamezia Terme?')).toBe('en');
    expect(detectLanguage('¿Cómo llego a Lamezia Terme mañana?')).toBe('es');
  });

  it('mantiene la lingua precedente per messaggi ambigui o brevi', () => {
    expect(detectLanguage('ok', 'en')).toBe('en');
    expect(detectLanguage('???', 'es')).toBe('es');
  });
});

describe('buildSmartReply — casi B&B, ringraziamenti e sicurezza URL', () => {
  it('gestisce tutti e 4 i casi B&B', async () => {
    // 1. Senza codice
    const noCode = await buildSmartReply('Consigli bnb?', null, null, 'it');
    expect(noCode.reply.text).toMatch(/centro storico/i);
    expect(noCode.reply.links?.some((l) => l.action === 'open_invite_modal')).toBe(true);

    // 2. Codice senza B&B incluso
    const noBnb = await buildSmartReply('Dove si trova il mio bnb?', baseInvitation, null, 'it');
    expect(noBnb.reply.text).toContain('FAM-TEST27');
    expect(noBnb.reply.text).toMatch(/non è previsto un B&B incluso/i);

    // 3. Codice con B&B incluso ma non assegnato
    const unassigned = await buildSmartReply(
      'Dove dormo?',
      { ...baseInvitation, haBnB: true },
      null,
      'it'
    );
    expect(unassigned.reply.text).toMatch(/ancora essere assegnato/i);

    // 4. Codice con B&B assegnato
    const assigned = await buildSmartReply(
      'Where is my bnb?',
      { ...baseInvitation, haBnB: true, bnbId: sampleBnb.id },
      sampleBnb,
      'en'
    );
    expect(assigned.lang).toBe('en');
    expect(assigned.reply.text).toContain('B&B Ulivi Antichi');
    expect(assigned.reply.links?.some((l) => l.href === sampleBnb.mapsUrl)).toBe(true);
  });

  it('risponde con un saluto di chiusura quando l’utente ringrazia', async () => {
    const itRes = await buildSmartReply('Grazie mille, tutto chiaro!', baseInvitation, null, 'it');
    expect(itRes.lang).toBe('it');
    expect(itRes.reply.text).toMatch(/Grazie a te/i);

    const enRes = await buildSmartReply('Thanks a lot!', null, null, 'en');
    expect(enRes.lang).toBe('en');
    expect(enRes.reply.text).toMatch(/Thank you/i);

    const esRes = await buildSmartReply('¡Muchas gracias!', null, null, 'es');
    expect(esRes.lang).toBe('es');
    expect(esRes.reply.text).toMatch(/Gracias a ti/i);
  });

  it('evita falsi positivi di parole corte (es. hotel non scatta meteo per "hot")', async () => {
    const res = await buildSmartReply('Do you recommend a hotel?', null, null, 'en');
    expect(res.reply.text).toMatch(/Church of San Domenico/i);
  });

  it('sanitizza URL HTTPS, numeri telefonici e link WhatsApp', () => {
    expect(isSafeHttps('https://example.com')).toBe(true);
    expect(isSafeHttps('http://example.com')).toBe(false);
    expect(isSafeHttps('javascript:alert(1)')).toBe(false);
    expect(sanitizeTel('+39 340-123 4567')).toBe('+393401234567');
    expect(buildWhatsAppUrl('340 123 4567', 'Ciao!')).toBe(
      'https://wa.me/393401234567?text=Ciao!'
    );
  });
});
