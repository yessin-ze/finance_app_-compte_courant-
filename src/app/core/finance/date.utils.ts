import { TransactionType } from './finance.models';

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, delta: number): string {
  const dt = parseIsoDate(iso);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return formatIsoDate(dt);
}

/** Exact calendar days between two ISO dates (excludes start day, includes end day) */
export function diffDays(startIso: string, endIso: string): number {
  if (!startIso || !endIso) return 0;
  const startMs = parseIsoDate(startIso).getTime();
  const endMs = parseIsoDate(endIso).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 0;
  const msPerDay = 86_400_000;
  return Math.round((endMs - startMs) / msPerDay);
}

export function getMonthNumber(iso: string): number {
  return Number(iso.split('-')[1]); // 1..12
}

/** Returns ISO date of the last calendar day of a given year & month (1..12) */
export function getMonthEndIso(year: number, month: number): string {
  return formatIsoDate(new Date(Date.UTC(year, month, 0)));
}

/**
 * Computes Value Date (Dv) from Operation Date (Dop):
 * - Credit: Dop + bankDaysCredit; if it lands on a holiday, push forward (+1)
 * - Debit:  Dop - bankDaysDebit;  if it lands on a holiday, push backward (-1)
 */
export function computeValueDate(
  opDate: string,
  type: TransactionType,
  bankDaysCredit: number,
  bankDaysDebit: number,
  holidays: string[]
): string {
  const holidaySet = new Set(holidays);
  const shift = type === 'CREDIT' ? bankDaysCredit : -bankDaysDebit;
  const step = type === 'CREDIT' ? 1 : -1;

  let dv = addDays(opDate, shift);
  while (holidaySet.has(dv)) {
    dv = addDays(dv, step);
  }
  return dv;
}

/** Returns [startIso, endIso, monthEndIsos[]] for a given year and quarter (1..4) */
export function getQuarterBounds(year: number, quarter: 1 | 2 | 3 | 4) {
  const startMonth = (quarter - 1) * 3 + 1;
  const startIso = `${year}-${String(startMonth).padStart(2, '0')}-01`;
  const monthEnds = [
    getMonthEndIso(year, startMonth),
    getMonthEndIso(year, startMonth + 1),
    getMonthEndIso(year, startMonth + 2),
  ];
  return { startIso, endIso: monthEnds[2], monthEnds };
}