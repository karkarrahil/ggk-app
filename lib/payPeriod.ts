/**
 * Pay-period logic.
 *
 * The company's invoices are CONTIGUOUS 14-day cycles. Observed boundaries from
 * the real spreadsheets: 21 Apr–4 May, 5 May–18 May, 19 May–1 Jun, 2 Jun–15 Jun
 * (a 14-day stride). We anchor on 2025-04-21 so generated periods line up exactly
 * with the company's existing cycle. INVOICE_BASE is set so the 2 Jun–15 Jun
 * period resolves to invoice #3020 (its value in the source file).
 *
 * (The brief calls these "15-day" cycles; the actual data is fortnightly, so we
 * follow the data to keep exports matching the company format. Both ANCHOR and
 * INVOICE_BASE are constants here and can be tuned if the company shifts cadence.)
 */

export const PERIOD_DAYS = 14;
const ANCHOR = Date.UTC(2025, 3, 21); // 2025-04-21
const INVOICE_BASE = 3017; // period index 3 (2 Jun 2025) -> 3020
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Parse a yyyy-mm-dd string to a UTC midnight timestamp. */
function toUTC(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, (m ?? 1) - 1, d ?? 1);
}

function toISODate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export interface PayPeriodInfo {
  /** Zero-based index of the period since the anchor date. */
  index: number;
  startDate: string; // yyyy-mm-dd
  endDate: string; // yyyy-mm-dd (inclusive)
  invoiceNo: number;
}

/** Which 14-day period does this date fall into? */
export function getPayPeriodForDate(dateStr: string): PayPeriodInfo {
  const t = toUTC(dateStr);
  const index = Math.floor((t - ANCHOR) / (PERIOD_DAYS * MS_PER_DAY));
  return getPayPeriodByIndex(index);
}

export function getPayPeriodByIndex(index: number): PayPeriodInfo {
  const startMs = ANCHOR + index * PERIOD_DAYS * MS_PER_DAY;
  const endMs = startMs + (PERIOD_DAYS - 1) * MS_PER_DAY;
  return {
    index,
    startDate: toISODate(startMs),
    endDate: toISODate(endMs),
    invoiceNo: INVOICE_BASE + index,
  };
}

export function getCurrentPayPeriod(now: Date = new Date()): PayPeriodInfo {
  return getPayPeriodForDate(now.toISOString().slice(0, 10));
}

/** Days remaining (inclusive of today) in the period containing `now`. */
export function daysRemaining(period: PayPeriodInfo, now: Date = new Date()): number {
  const end = toUTC(period.endDate);
  const today = toUTC(now.toISOString().slice(0, 10));
  return Math.max(0, Math.round((end - today) / MS_PER_DAY) + 1);
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmt(dateStr: string): string {
  const [, m, d] = dateStr.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** e.g. "2 Jun – 15 Jun" */
export function formatPeriodLabel(period: PayPeriodInfo): string {
  return `${fmt(period.startDate)} – ${fmt(period.endDate)}`;
}

/** e.g. "02 Jun to 15 Jun" — matches the Excel "Pay Period" wording. */
export function formatPeriodSheet(period: PayPeriodInfo): string {
  const pad = (s: string) => {
    const [, m, d] = s.split("-").map(Number);
    return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]}`;
  };
  return `${pad(period.startDate)} to ${pad(period.endDate)}`;
}
