/**
 * Indian Standard Time (Asia/Kolkata) formatting utilities for Gate Security & Metro Visitor Tokens.
 */

export function formatIstDateTime(input: Date | number = new Date()): string {
  const date = typeof input === 'number' ? new Date(input) : input;
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
  return `${formatted} IST`;
}

export function formatIstTimeShort(input: Date | number = new Date()): string {
  const date = typeof input === 'number' ? new Date(input) : input;
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${formatted} IST`;
}

export function formatVisitDuration(minutes?: number): string {
  if (minutes === undefined || minutes === null || Number.isNaN(minutes)) return '';
  if (minutes < 1) return '< 1 min';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min${mins === 1 ? '' : 's'}`;
  return `${hrs}h ${mins}m`;
}
