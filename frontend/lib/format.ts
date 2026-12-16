// ERCOT runs on Central time, so every timestamp is shown in America/Chicago
// whatever the viewer's own zone.
const TIME_ZONE = 'America/Chicago';

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const wholeNumberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const clockFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const dayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

export const MISSING = 'n/a';
const HOUR = 3_600_000;

/** The ERCOT hour (hour ending) that contains an interval ending at `epochMs`. */
export function hourEnding(epochMs: number): number {
  return Math.ceil(epochMs / HOUR) * HOUR;
}

export function formatPrice(value: number | null): string {
  return value === null ? MISSING : priceFormatter.format(value);
}

export function formatSignedPrice(value: number | null): string {
  if (value === null) return MISSING;
  return value > 0 ? `+${priceFormatter.format(value)}` : priceFormatter.format(value);
}

export function formatMegawatts(value: number | null): string {
  return value === null ? MISSING : `${wholeNumberFormatter.format(value)} MW`;
}

export function formatPercent(value: number | null): string {
  return value === null ? MISSING : `${decimalFormatter.format(value)}%`;
}

/** Interval end as ERCOT writes it: the interval that closes at midnight is 24:00. */
export function formatClock(epochMs: number): string {
  const clock = clockFormatter.format(epochMs);
  return clock === '00:00' ? '24:00' : clock;
}

export function formatDay(epochMs: number): string {
  return dayFormatter.format(epochMs - 1);
}

export function formatStamp(epochMs: number): string {
  return `${formatDay(epochMs)}, ${formatClock(epochMs)} CT`;
}
