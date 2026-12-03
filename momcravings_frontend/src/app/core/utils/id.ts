import { toIsoDate } from './date';

/** Short random id suitable for mock records (the backend will issue real ids). */
export function newId(prefix = ''): string {
  const rand = crypto.getRandomValues(new Uint32Array(2));
  return prefix + rand[0].toString(36) + rand[1].toString(36).slice(0, 4);
}

/** Human-friendly reference number, e.g. MC-20261202-4821. */
export function referenceNumber(prefix: string, date = new Date()): string {
  const ymd = toIsoDate(date).replaceAll('-', '');
  const seq = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${ymd}-${seq}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
