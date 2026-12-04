/**
 * Calendar-day helpers that use the user's LOCAL timezone.
 *
 * `toISOString().split('T')[0]` gives the UTC day, which is wrong for anyone
 * outside UTC (e.g. in IST a problem solved at 1 AM would count as "yesterday").
 */

/** Returns YYYY-MM-DD for the given date in the local timezone. */
export function toLocalDateKey(input: Date | string | number = new Date()): string {
  const d = input instanceof Date ? input : new Date(input);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Whole-day difference between two YYYY-MM-DD keys (b - a). */
export function diffDateKeys(a: string, b: string): number {
  const toUtc = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y, (m || 1) - 1, d || 1);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}
