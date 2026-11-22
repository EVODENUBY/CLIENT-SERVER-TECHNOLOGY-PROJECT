const DEADLINE_BUFFER_MS = 1_000;
const MAX_REFETCH_WAIT_MS = 60_000;

export function deadlineRefetchInterval(deadlines: Array<string | null | undefined>): number | false {
  const now = Date.now();
  const timestamps = deadlines
    .map((value) => (value ? new Date(value).getTime() : Number.NaN))
    .filter((value) => Number.isFinite(value))
    .sort((left, right) => left - right);

  const nextDeadline = timestamps[0];
  if (nextDeadline === undefined) return false;
  if (nextDeadline <= now) return DEADLINE_BUFFER_MS;

  return Math.min(Math.max(nextDeadline - now + DEADLINE_BUFFER_MS, DEADLINE_BUFFER_MS), MAX_REFETCH_WAIT_MS);
}
