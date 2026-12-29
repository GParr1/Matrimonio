import { describe, expect, it } from 'vitest';
import {
  validateEmail,
  validateHttpsUrl,
  validateInviteCode,
  validateNumberRange,
  validatePhone,
  validateRequiredText,
} from '../utils/formValidation';

describe('formValidation', () => {
  it('valida email opzionale e obbligatoria con regex', () => {
    expect(validateEmail('', false)).toBeNull();
    expect(validateEmail('', true)).not.toBeNull();
    expect(validateEmail('marco.rossi@esempio.it', true)).toBeNull();
    expect(validateEmail('marco@dominio', true)).not.toBeNull();
    expect(validateEmail('non-valida', false)).not.toBeNull();
  });

  it('valida telefono internazionale e italiano con conteggio cifre', () => {
    expect(validatePhone('', false)).toBeNull();
    expect(validatePhone('', true)).not.toBeNull();
    expect(validatePhone('+39 340 123 4567', true)).toBeNull();
    expect(validatePhone('0968-123456', false)).toBeNull();
    expect(validatePhone('12345', false)).not.toBeNull();
    expect(validatePhone('abc1234567', false)).not.toBeNull();
  });

  it('valida codice invito con caratteri consentiti', () => {
    expect(validateInviteCode('FAM-ROSSI27', true)).toBeNull();
    expect(validateInviteCode('AB', true)).not.toBeNull();
    expect(validateInviteCode('FAM ROSSI!', true)).not.toBeNull();
  });

  it('valida link https, testo obbligatorio e intervalli numerici', () => {
    expect(validateHttpsUrl('', false)).toBeNull();
    expect(validateHttpsUrl('http://esempio.it', false)).not.toBeNull();
    expect(validateHttpsUrl('https://maps.google.com/?q=Maida', true)).toBeNull();
    expect(validateRequiredText(' ', 'Nome', 2)).not.toBeNull();
    expect(validateRequiredText('Alma', 'Nome', 2)).toBeNull();
    expect(validateNumberRange(5, 'Camere', 1, 10)).toBeNull();
    expect(validateNumberRange(12, 'Camere', 1, 10)).not.toBeNull();
  });
});
