/**
 * Shared validation boundaries & patterns synced verbatim with
 * firebase-blueprint.json and firestore.rules.
 */

export const VALIDATION_LIMITS = {
  idMax: 128,
  fullNameMin: 2,
  fullNameMax: 100,
  emailMin: 3,
  emailMax: 150,
  mobileMax: 25,
  planterNameMin: 2,
  planterNameMax: 100,
  treeNameMin: 2,
  treeNameMax: 120,
  locationMin: 2,
  locationMax: 160,
  treeCountMin: 1,
  treeCountMax: 50000,
  descriptionMax: 1000,
  imageUrlMax: 500,
  reviewNoteMax: 300,
  awarenessTitleMin: 3,
  awarenessTitleMax: 140,
  awarenessSummaryMin: 10,
  awarenessSummaryMax: 300,
  awarenessDescMin: 20,
  awarenessDescMax: 2500,
  awarenessKeyPointsMax: 600,
  activityDescMin: 3,
  activityDescMax: 300,
} as const;

export const VALIDATION_PATTERNS = {
  safeId: /^[a-zA-Z0-9_-]+$/,
  isoDate: /^\d{4}-\d{2}-\d{2}$/,
  safeImageUrl: /^(|https:\/\/[^\s]+|\/src\/assets\/images\/[a-zA-Z0-9_\-.]+)$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  mobile: /^[0-9+\-\s()]{0,25}$/,
} as const;

export const ADMIN_EMAIL = 'rohanp03120@gmail.com';
export const ANNUAL_TREE_TARGET = 10000;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.length > VALIDATION_LIMITS.imageUrlMax) return false;
  return VALIDATION_PATTERNS.safeImageUrl.test(trimmed);
}

export function formatIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function csvEscape(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
