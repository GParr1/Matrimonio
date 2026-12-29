export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_REGEX = /^[+]?[\d\s().-]{7,25}$/;
export const INVITE_CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{2,63}$/;
export const HTTPS_URL_REGEX = /^https:\/\/[^\s/$.?#].[^\s]*$/i;

export function validateRequiredText(
  raw: string,
  label: string,
  minLength = 2
): string | null {
  const cleaned = raw.trim();
  if (!cleaned) {
    return `Il campo "${label}" è obbligatorio.`;
  }
  if (cleaned.length < minLength) {
    return `Inserisci almeno ${minLength} caratteri per "${label}".`;
  }
  return null;
}

export function validateEmail(raw: string, required = false): string | null {
  const cleaned = raw.trim();
  if (!cleaned) {
    return required ? 'Inserisci un indirizzo email valido.' : null;
  }
  if (!EMAIL_REGEX.test(cleaned)) {
    return 'Inserisci un indirizzo email valido (es. nome@esempio.it).';
  }
  return null;
}

export function validatePhone(raw: string, required = false): string | null {
  const cleaned = raw.trim();
  if (!cleaned) {
    return required ? 'Inserisci un numero di telefono valido.' : null;
  }
  const digitsCount = cleaned.replace(/\D/g, '').length;
  if (!PHONE_REGEX.test(cleaned) || digitsCount < 7 || digitsCount > 15) {
    return 'Inserisci un numero di telefono valido (es. +39 340 123 4567).';
  }
  return null;
}

export function validateInviteCode(raw: string, required = true): string | null {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) {
    return required ? 'Inserisci il codice del tuo invito.' : null;
  }
  if (!INVITE_CODE_REGEX.test(cleaned)) {
    return 'Il codice invito deve avere almeno 3 caratteri (solo lettere, numeri, trattini o underscore).';
  }
  return null;
}

export function validateHttpsUrl(raw: string, required = false): string | null {
  const cleaned = raw.trim();
  if (!cleaned) {
    return required ? 'Inserisci un URL valido che inizi con https://.' : null;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' || !HTTPS_URL_REGEX.test(cleaned)) {
      return 'Inserisci un link valido che inizi con https://';
    }
    return null;
  } catch {
    return 'Inserisci un link valido che inizi con https://';
  }
}

export function validateNumberRange(
  value: number,
  label: string,
  min: number,
  max: number
): string | null {
  if (!Number.isFinite(value) || value < min || value > max) {
    return `${label} deve essere compreso tra ${min} e ${max}.`;
  }
  return null;
}

export function scrollToFirstError(container?: ParentNode | null): void {
  if (typeof window === 'undefined') return;
  const scope: ParentNode = container || document;

  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      const invalidField = scope.querySelector<HTMLElement>(
        '[aria-invalid="true"]'
      );
      const errorBanner = scope.querySelector<HTMLElement>(
        '[data-field-error="true"], [role="alert"]'
      );
      const target = invalidField || errorBanner;
      if (!target) return;

      target.scrollIntoView({ behavior: 'smooth', block: 'center' });

      if (
        invalidField &&
        (invalidField instanceof HTMLInputElement ||
          invalidField instanceof HTMLTextAreaElement ||
          invalidField instanceof HTMLSelectElement)
      ) {
        try {
          invalidField.focus({ preventScroll: true });
        } catch {
          invalidField.focus();
        }
      }
    }, 30);
  });
}
