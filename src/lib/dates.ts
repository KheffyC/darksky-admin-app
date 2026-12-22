/*
 * Dates come in two shapes, and mixing them up shifts things by a day:
 *
 *   - Calendar dates (birthdays, due dates, show dates) are YYYY-MM-DD with no
 *     time. `new Date('2026-10-05')` reads them as midnight UTC, which is the
 *     afternoon of Oct 4 in California, so never parse them that way.
 *   - Timestamps (payment times, edits) are moments in time. The database
 *     stores them in UTC without a zone marker.
 *
 * The org is in California, so "what day was it" always means Pacific time,
 * whether the code runs in a browser or on a UTC server.
 */
export const ORG_TIME_ZONE = 'America/Los_Angeles';

/** A Date from a database timestamp (no zone means UTC), an ISO string, or a Date. */
export function parseTimestamp(value: string | Date) {
  if (value instanceof Date) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00Z`);
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(' ', 'T')}Z`);
}

/** The Pacific calendar date (YYYY-MM-DD) a timestamp falls on. */
export function pacificDate(value: string | Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ORG_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(parseTimestamp(value));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Today's date, weekday, and hour in Pacific time, regardless of where the code runs. */
export function pacificToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ORG_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    weekday: get('weekday'), // 'Mon', 'Tue', …
    hour: Number(get('hour')),
  };
}

/** Today as YYYY-MM-DD in Pacific time. */
export function todayISO() {
  return pacificToday().date;
}

/** YYYY-MM-DD plus or minus whole days. */
export function addDays(date: string, days: number) {
  const result = new Date(`${date}T12:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/**
 * The timestamp to store for a payment entered as a plain date: noon Pacific
 * (20:00 UTC lands on the same Pacific day in standard and daylight time).
 * Full timestamps are kept as they are.
 */
export function paymentTimestamp(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T20:00:00.000Z`;
  return parseTimestamp(value).toISOString();
}

/** A payment is late only if it landed on a Pacific day after the due date. Paying any time on the due date is on time. */
export function isPaidLate(paymentDate: string | Date, dueDate: string) {
  return pacificDate(paymentDate) > dueDate.slice(0, 10);
}

/** A due date has passed once its whole Pacific day is over. */
export function isPastDue(dueDate: string, today = todayISO()) {
  return dueDate.slice(0, 10) < today;
}

/** Whole years old as of today (Pacific) from a YYYY-MM-DD birthday. */
export function ageFromBirthday(birthday: string | null | undefined, today = todayISO()) {
  if (!birthday) return null;
  const [year, month, day] = birthday.slice(0, 10).split('-').map(Number);
  const [nowYear, nowMonth, nowDay] = today.split('-').map(Number);
  if (!year || !month || !day) return null;
  let age = nowYear - year;
  if (nowMonth < month || (nowMonth === month && nowDay < day)) age--;
  return age;
}

/** Format a YYYY-MM-DD calendar date without shifting it. Defaults to "Oct 5, 2026". */
export function formatCalendarDate(value: string | null | undefined, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return '';
  return new Date(`${value.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
}

/** Format a timestamp in Pacific time. Defaults to "Oct 5, 2026". */
export function formatTimestamp(value: string | Date | null | undefined, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return '';
  return parseTimestamp(value).toLocaleString('en-US', { ...options, timeZone: ORG_TIME_ZONE });
}

/** "Oct 5, 2026, 7:42 PM" in Pacific time. */
export function formatTimestampWithTime(value: string | Date | null | undefined) {
  return formatTimestamp(value, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** "Oct 5" from a YYYY-MM-DD date (pinned to noon so the day never shifts across timezones). */
export function formatShortDate(value: string | null | undefined) {
  if (!value) return '';
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** "just now", "5m ago", "3h ago", "Mon 9:14 AM", or "Oct 5" for older timestamps. */
export function formatRelativeTime(value: string | null | undefined) {
  if (!value) return '';
  const date = parseTimestamp(value);
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 6) return `${Math.round(minutes / 60)}h ago`;
  if (minutes < 60 * 24 * 6) {
    return date.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: ORG_TIME_ZONE });
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: ORG_TIME_ZONE });
}

/** "2:30 PM" from 'HH:MM'. */
export function formatTime(value: string | null | undefined) {
  if (!value) return '';
  const [hours, minutes] = value.split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/** "Sat, Oct 10" from a YYYY-MM-DD date. */
export function formatDayDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

/** YYYY-MM-DD for a local Date. */
export function toISODate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
