export const VALIDATION_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  SLUG_REGEX: /^[a-z0-9\-]+$/,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  CERT_CODE_REGEX: /^[A-Z0-9\-]+$/,
  DISPLAY_NAME_MAX: 100,
  BIO_MAX: 500,
  EMAIL_MAX: 160,
  TITLE_MAX: 160,
  SUBJECT_MAX: 160,
  MESSAGE_MAX: 4000,
  SUMMARY_MAX: 400,
  CONTENT_MAX: 3000,
  SCOPE_MAX: 200,
  TARGET_MAX: 240,
};

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidId(value: string): boolean {
  return value.length >= 1 && value.length <= 128 && VALIDATION_LIMITS.ID_REGEX.test(value);
}

export function isValidEmail(value: string): boolean {
  return value.length >= 5 && value.length <= VALIDATION_LIMITS.EMAIL_MAX && VALIDATION_LIMITS.EMAIL_REGEX.test(value.trim());
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}
