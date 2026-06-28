/** Display helpers shared by client components. */

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2026-06-02" -> { dow: "MON", dnum: "2", label: "Mon, 2 Jun" } */
export function describeDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    dow: DOW[dt.getUTCDay()].toUpperCase(),
    dnum: String(d),
    label: `${DOW[dt.getUTCDay()]}, ${d} ${MONTHS[m - 1]}`,
  };
}

/** "13:00" -> "1:00 PM" */
export function formatTime12(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

/** Round-trip-safe hours label, e.g. 4 -> "4", 4.5 -> "4.5" */
export function formatHours(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}
