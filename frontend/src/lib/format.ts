export function formatDate(value: string | null | undefined): string {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(value));
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return 'Time TBC';
  const match = value.match(/^(\d{2}):(\d{2})$/);
  return match ? `${match[1]}:${match[2]}` : value;
}

export function formatTimeWindow(startTime: string | null | undefined, endTime: string | null | undefined): string {
  if (!startTime && !endTime) return 'Time TBC';
  if (!startTime) return formatTime(endTime);
  if (!endTime) return formatTime(startTime);
  return `${formatTime(startTime)}–${formatTime(endTime)}`;
}

export function formatTruckIdentity(truckName: string | null | undefined, registrationNumber: string | null | undefined): string {
  if (truckName && registrationNumber) return `${truckName} · ${registrationNumber}`;
  return truckName || registrationNumber || 'Unassigned';
}
