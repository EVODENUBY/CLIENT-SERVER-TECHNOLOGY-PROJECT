import { WEEKDAYS, type Weekday } from '../constants/enums';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_BY_JS_INDEX = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;

export function todayInTimeZone(timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${values.year}-${values.month}-${values.day}`;
}

export function dateFromYmd(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function ymdFromDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function weekdayFromDate(value: Date): Weekday {
  return WEEKDAY_BY_JS_INDEX[value.getUTCDay()];
}

export function datesForWeekday(weekday: Weekday, days: number, startYmd = todayInTimeZone('UTC')): Date[] {
  const start = dateFromYmd(startYmd);
  const targetIndex = (WEEKDAYS.indexOf(weekday) + 1) % 7;
  const delta = (targetIndex - start.getUTCDay() + 7) % 7;
  const first = new Date(start.getTime() + delta * DAY_MS);
  const results: Date[] = [];

  for (let cursor = first.getTime(); ymdFromDate(new Date(cursor)) <= ymdFromDate(new Date(start.getTime() + days * DAY_MS)); cursor += 7 * DAY_MS) {
    results.push(new Date(cursor));
  }

  return results;
}

export function deadlineForDate(date: Date, hour: number, minute: number): Date {
  const ymd = ymdFromDate(date);
  const hours = String(hour).padStart(2, '0');
  const minutes = String(minute).padStart(2, '0');
  return new Date(`${ymd}T${hours}:${minutes}:00.000Z`);
}

export function timeToMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = value.match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function isValidTimeWindow(startTime: string | null | undefined, endTime: string | null | undefined): boolean {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  return start !== null && end !== null && end > start;
}

export function deadlineForEndTime(date: Date, endTime: string | null | undefined): Date | null {
  const minutes = timeToMinutes(endTime);
  if (minutes === null) return null;
  return deadlineForDate(date, Math.floor(minutes / 60), minutes % 60);
}
