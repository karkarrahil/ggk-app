/**
 * Shared calculation helpers.
 *
 * CRITICAL RULE: Total Hours is always derived from start/end time,
 * never typed by hand. Overnight shifts (end past midnight) must work,
 * e.g. 23:00 -> 03:00 = 4 hours.
 */

/** Parse "HH:MM" into minutes since midnight. Returns null if malformed. */
export function parseTimeToMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time?.trim() ?? "");
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Calculate total hours between a start and end "HH:MM".
 * If end is at or before start, it is treated as the next day (overnight).
 * Returns hours rounded to 2 decimals, or null if either time is invalid.
 */
export function calculateTotalHours(
  startTime: string,
  endTime: string
): number | null {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start === null || end === null) return null;

  let diff = end - start;
  if (diff <= 0) diff += 24 * 60; // overnight wrap

  return Math.round((diff / 60) * 100) / 100;
}
