/**
 * Pay-period logic.
 *
 * The company runs CONTIGUOUS 14-day (fortnightly) cycles. Per their official
 * notice, recent/upcoming cycles are:
 *   7 Apr–20 Apr, 21 Apr–4 May, 5 May–18 May, 19 May–1 Jun,
 *   2 Jun–15 Jun, 16 Jun–29 Jun  (each ends on a Monday; all 2026).
 * We anchor on a confirmed cycle start (2 Jun 2026) so every generated period
 * lines up exactly with the company calendar. INVOICE_BASE is set so the
 * 2 Jun–15 Jun period resolves to invoice #3020 (its value in the source file).
 *
 * (The original brief called these "15-day" cycles; the company's actual cadence
 * is fortnightly, so we follow the company calendar. ANCHOR/INVOICE_BASE are
 * constants here and can be tuned if the company ever shifts cadence.)
 */

export const PERIOD_DAYS = 14;
const ANCHOR = Date.UTC(2026, 5, 2); // 2026-06-02 (confirmed cycle start)
const INVOICE_BASE = 3020; // index 0 (2 Jun–15 Jun) -> invoice #3020
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Parse a yyyy-mm-dd string to a UTC midnight timestamp. */
function toUTC(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, (m ?? 1) - 1, d ?? 1);
}

function toISODate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Today's date as yyyy-mm-dd in Australia/Sydney, regardless of the server's
 * or client's own timezone. The company operates on Sydney local time, so
 * pay periods and default shift dates must be anchored to it — using
 * `Date.toISOString()` (UTC) instead makes the date roll over up to ~11h
 * early for Sydney users, showing "yesterday" for most of their morning.
 */
export function sydneyTodayISO(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Sydney",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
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
  return getPayPeriodForDate(sydneyTodayISO(now));
}

/** Days remaining (inclusive of today) in the period containing `now`. */
export function daysRemaining(period: PayPeriodInfo, now: Date = new Date()): number {
  const end = toUTC(period.endDate);
  const today = toUTC(sydneyTodayISO(now));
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
