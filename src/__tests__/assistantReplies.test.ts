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

describe('buildSmartReply — B&B privacy, navetta, foto e sicurezza URL', () => {
  it('rispetta la privacy sul B&B per chi non ha un B&B offerto', async () => {
    // 1. Senza codice: NON deve accennare a ospitalità offerta/inclusa
    const noCode = await buildSmartReply('Consigli bnb?', null, null, 'it');
    expect(noCode.reply.text).toMatch(/centro storico/i);
    expect(noCode.reply.text).not.toMatch(/inclus[oa]|offert[oa]|non è previsto/i);
    expect(noCode.reply.links?.some((l) => l.action === 'open_invite_modal')).toBe(true);

    // 2. Codice senza B&B: NON deve accennare a ospitalità offerta/inclusa
    const noBnb = await buildSmartReply('Dove si trova il mio bnb?', baseInvitation, null, 'it');
    expect(noBnb.reply.text).toMatch(/centro storico/i);
    expect(noBnb.reply.text).not.toMatch(/inclus[oa]|offert[oa]|non è previsto/i);

    // English & Spanish privacy checks
    const enNoBnb = await buildSmartReply('Where should I stay?', baseInvitation, null, 'en');
    expect(enNoBnb.reply.text).not.toMatch(/included|offered|not included/i);

    const esNoBnb = await buildSmartReply('¿Dónde dormir?', baseInvitation, null, 'es');
    expect(esNoBnb.reply.text).not.toMatch(/incluido|por nuestra cuenta|no hay un b&b/i);
  });

  it('informa chi ha il B&B sulla notte offerta, prolungamento diretto e navetta', async () => {
    const unassigned = await buildSmartReply(
      'Dove dormo?',
      { ...baseInvitation, haBnB: true },
      null,
      'it'
    );
    expect(unassigned.reply.text).toMatch(/offerta da noi/i);
    expect(unassigned.reply.text).toMatch(/prolungare il soggiorno/i);
    expect(unassigned.reply.text).toMatch(/navetta/i);

    const assigned = await buildSmartReply(
      'Where is my bnb?',
      { ...baseInvitation, haBnB: true, bnbId: sampleBnb.id },
      sampleBnb,
      'en'
    );
    expect(assigned.lang).toBe('en');
    expect(assigned.reply.text).toContain('B&B Ulivi Antichi');
    expect(assigned.reply.text).toMatch(/offered by us/i);
    expect(assigned.reply.text).toMatch(/extend directly/i);
    expect(assigned.reply.text).toMatch(/shuttle/i);
    expect(assigned.reply.links?.some((l) => l.href === sampleBnb.mapsUrl)).toBe(true);
  });

  it('spiega la navetta tra chiesa e ricevimento, citando il B&B solo a chi ne ha diritto', async () => {
    const withoutBnb = await buildSmartReply(
      'Come mi sposto dalla chiesa al ricevimento?',
      baseInvitation,
      null,
      'it'
    );
    expect(withoutBnb.reply.text).toMatch(/navetta/i);
    expect(withoutBnb.reply.text).toMatch(/Tenuta Balzano/i);
    expect(withoutBnb.reply.text).not.toMatch(/B&B/i);

    const withBnb = await buildSmartReply(
      'C’è una navetta dalla chiesa al ricevimento?',
      { ...baseInvitation, haBnB: true },
      sampleBnb,
      'it'
    );
    expect(withBnb.reply.text).toMatch(/navetta/i);
    expect(withBnb.reply.text).toMatch(/B&B/i);
  });

  it('non espone link diretti alla cartella Google Drive nella risposta sulle foto', async () => {
    const photoRes = await buildSmartReply('Come carico le foto?', baseInvitation, null, 'it');
    expect(photoRes.reply.text).toMatch(/Galleria/i);
    expect(photoRes.reply.text).not.toMatch(/Google Drive/i);
    expect(photoRes.reply.links?.some((l) => (l.href || '').includes('drive.google.com'))).toBe(false);
    expect(photoRes.reply.links?.some((l) => l.to === '/galleria')).toBe(true);
  });

  it('risponde con un saluto di chiusura quando l’utente ringrazia', async () => {
    const itRes = await buildSmartReply('Grazie mille, tutto chiaro!', baseInvitation, null, 'it');
    expect(itRes.lang).toBe('it');
    expect(itRes.reply.text).toMatch(/piacere/i);

    const enRes = await buildSmartReply('Thanks a lot!', null, null, 'en');
    expect(enRes.lang).toBe('en');
    expect(enRes.reply.text).toMatch(/Happy to help/i);

    const esRes = await buildSmartReply('¡Muchas gracias!', null, null, 'es');
    expect(esRes.lang).toBe('es');
    expect(esRes.reply.text).toMatch(/Encantado/i);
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
