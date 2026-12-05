/*
  The shop runs on Sri Lanka time (UTC+05:30, no DST) but the server runs on
  UTC. "Today" must always mean today in Colombo, otherwise orders placed
  between 00:00 and 05:30 land on the wrong day.
*/

const COLOMBO_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** UTC instants bounding the Colombo calendar day containing `at`. */
export function colomboDayRange(at: Date = new Date()) {
  const shifted = new Date(at.getTime() + COLOMBO_OFFSET_MS);
  const midnightUtc = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
  );
  const start = new Date(midnightUtc - COLOMBO_OFFSET_MS);
  const end = new Date(start.getTime() + DAY_MS - 1);
  return { start, end };
}

/** Colombo midnight for a `YYYY-MM-DD` string (as typed into a date input). */
export function colomboDateStart(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1) - COLOMBO_OFFSET_MS);
}

export function colomboDateEnd(ymd: string) {
  return new Date(colomboDateStart(ymd).getTime() + DAY_MS - 1);
}

export function isColomboToday(d: Date | string) {
  const t = new Date(d).getTime();
  const { start, end } = colomboDayRange();
  return t >= start.getTime() && t <= end.getTime();
}

const TZ = "Asia/Colombo";

export const fmtTime = (d: Date | string) =>
  new Date(d).toLocaleTimeString("en-LK", { hour: "numeric", minute: "2-digit", timeZone: TZ });

export const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });

export const fmtDateTime = (d: Date | string) =>
  new Date(d).toLocaleString("en-LK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TZ,
  });

/** "2h ago", "just now" — for the action queue. */
export function ago(d: Date | string, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - new Date(d).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  return `${days}d ago`;
}
