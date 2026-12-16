// Reads ERCOT's public dashboard feeds and checks every field before use.
// A feed that fails to load or validate is reported as an error, never patched.

const FEED_BASE = 'https://www.ercot.com/api/1/services/read/dashboards';

export const ERCOT_DASHBOARDS_URL = 'https://www.ercot.com/gridmktinfo/dashboards';
export const REVALIDATE_SECONDS = 300;

export const POINTS = [
  { key: 'hbHubAvg', code: 'HB_HUBAVG', name: 'Hub average', kind: 'hub' },
  { key: 'hbBusAvg', code: 'HB_BUSAVG', name: 'Bus average', kind: 'hub' },
  { key: 'hbHouston', code: 'HB_HOUSTON', name: 'Houston', kind: 'hub' },
  { key: 'hbNorth', code: 'HB_NORTH', name: 'North', kind: 'hub' },
  { key: 'hbSouth', code: 'HB_SOUTH', name: 'South', kind: 'hub' },
  { key: 'hbWest', code: 'HB_WEST', name: 'West', kind: 'hub' },
  { key: 'hbPan', code: 'HB_PAN', name: 'Panhandle', kind: 'hub' },
  { key: 'lzAen', code: 'LZ_AEN', name: 'Austin Energy', kind: 'zone' },
  { key: 'lzCps', code: 'LZ_CPS', name: 'CPS Energy', kind: 'zone' },
  { key: 'lzHouston', code: 'LZ_HOUSTON', name: 'Houston', kind: 'zone' },
  { key: 'lzLcra', code: 'LZ_LCRA', name: 'LCRA', kind: 'zone' },
  { key: 'lzNorth', code: 'LZ_NORTH', name: 'North', kind: 'zone' },
  { key: 'lzRaybn', code: 'LZ_RAYBN', name: 'Rayburn', kind: 'zone' },
  { key: 'lzSouth', code: 'LZ_SOUTH', name: 'South', kind: 'zone' },
  { key: 'lzWest', code: 'LZ_WEST', name: 'West', kind: 'zone' },
] as const;

export type PointKey = (typeof POINTS)[number]['key'];

/** Settlement point prices in $/MWh for one interval. A point ERCOT left blank is null. */
export interface PriceRow {
  /** Interval end, epoch ms. 15-minute intervals for real-time, hours for day-ahead. */
  end: number;
  prices: Record<PointKey, number | null>;
}

export interface PricesFeed {
  lastUpdated: number;
  realTime: PriceRow[];
  dayAhead: (PriceRow & { hourEnding: number })[];
}

export interface DemandRow {
  end: number;
  /** System demand, MW. */
  demand: number;
  /** Committed capacity, MW. */
  capacity: number;
  /** Available capacity, MW. ERCOT publishes it on forecast rows only. */
  available: number | null;
  forecast: boolean;
}

export interface SupplyDemandFeed {
  lastUpdated: number;
  rows: DemandRow[];
}

export interface MixInterval {
  end: number;
  wind: number;
  solar: number;
  /** Total generation, MW, counting storage only when it discharges. */
  total: number;
}

export interface FuelMixFeed {
  lastUpdated: number;
  intervals: MixInterval[];
}

export type Feed<T> = { ok: true; data: T } | { ok: false; error: string };

export class FeedError extends Error {
  override name = 'FeedError';
}

const ERCOT_TIME = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})([+-])(\d{2})(\d{2})$/;

/** Parses ERCOT's "2026-12-16 06:00:00-0600" timestamps to epoch ms. */
export function parseErcotTime(value: unknown, path = 'timestamp'): number {
  const match = typeof value === 'string' ? ERCOT_TIME.exec(value) : null;
  if (!match) {
    throw new FeedError(`${path}: expected an ERCOT timestamp, got ${JSON.stringify(value)}`);
  }
  const n = (group: number) => Number(match[group]);
  const offsetMinutes = (match[7] === '-' ? -1 : 1) * (n(8) * 60 + n(9));
  return Date.UTC(n(1), n(2) - 1, n(3), n(4), n(5), n(6)) - offsetMinutes * 60_000;
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new FeedError(`${path}: expected an object`);
  }
  return value as Record<string, unknown>;
}

function list(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new FeedError(`${path}: expected an array`);
  }
  return value;
}

function finite(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new FeedError(`${path}: expected a number, got ${JSON.stringify(value)}`);
  }
  return value;
}

function finiteOrNull(value: unknown, path: string): number | null {
  return value === null || value === undefined ? null : finite(value, path);
}

function byEnd<T extends { end: number }>(rows: T[]): T[] {
  return rows.sort((a, b) => a.end - b.end);
}

function priceRow(value: unknown, path: string): PriceRow {
  const row = record(value, path);
  const prices = {} as Record<PointKey, number | null>;
  for (const point of POINTS) {
    prices[point.key] = finiteOrNull(row[point.key], `${path}.${point.key}`);
  }
  return { end: finite(row.interval, `${path}.interval`), prices };
}

export function parsePrices(json: unknown): PricesFeed {
  const root = record(json, 'prices');
  const realTime = list(root.rtSppData, 'prices.rtSppData').map((row, i) =>
    priceRow(row, `prices.rtSppData[${i}]`)
  );
  const dayAhead = list(root.damSppData, 'prices.damSppData').map((row, i) => {
    const path = `prices.damSppData[${i}]`;
    const hourEnding = finite(record(row, path).hourEnding, `${path}.hourEnding`);
    return { ...priceRow(row, path), hourEnding };
  });
  return {
    lastUpdated: parseErcotTime(root.lastUpdated, 'prices.lastUpdated'),
    realTime: byEnd(realTime),
    dayAhead: byEnd(dayAhead),
  };
}

export function parseSupplyDemand(json: unknown): SupplyDemandFeed {
  const root = record(json, 'supplyDemand');
  const rows = list(root.data, 'supplyDemand.data').map((value, i): DemandRow => {
    const path = `supplyDemand.data[${i}]`;
    const row = record(value, path);
    const forecast = finite(row.forecast, `${path}.forecast`);
    if (forecast !== 0 && forecast !== 1) {
      throw new FeedError(`${path}.forecast: expected 0 or 1`);
    }
    return {
      end: finite(row.epoch, `${path}.epoch`),
      demand: finite(row.demand, `${path}.demand`),
      capacity: finite(row.capacity, `${path}.capacity`),
      available: finiteOrNull(row.available, `${path}.available`),
      forecast: forecast === 1,
    };
  });
  return {
    lastUpdated: parseErcotTime(root.lastUpdated, 'supplyDemand.lastUpdated'),
    rows: byEnd(rows),
  };
}

const GENERATION = [
  'Coal and Lignite',
  'Hydro',
  'Nuclear',
  'Other',
  'Solar',
  'Wind',
  'Natural Gas',
  'Power Storage Discharging',
] as const;

export function parseFuelMix(json: unknown): FuelMixFeed {
  const root = record(json, 'fuelMix');
  const days = record(root.data, 'fuelMix.data');
  const intervals: MixInterval[] = [];
  for (const [day, value] of Object.entries(days)) {
    for (const [stamp, fuels] of Object.entries(record(value, `fuelMix.data.${day}`))) {
      const path = `fuelMix.data.${day}.${stamp}`;
      const mix = record(fuels, path);
      const gen = (fuel: string) => finite(record(mix[fuel], `${path}.${fuel}`).gen, `${path}.${fuel}.gen`);
      const total = GENERATION.reduce((sum, fuel) => sum + gen(fuel), 0);
      intervals.push({ end: parseErcotTime(stamp, path), wind: gen('Wind'), solar: gen('Solar'), total });
    }
  }
  return {
    lastUpdated: parseErcotTime(root.lastUpdated, 'fuelMix.lastUpdated'),
    intervals: byEnd(intervals),
  };
}

async function readFeed<T>(name: string, parse: (json: unknown) => T): Promise<Feed<T>> {
  try {
    // Next caches only 200 responses, so a failed refresh keeps serving the last good copy.
    const response = await fetch(`${FEED_BASE}/${name}.json`, {
      headers: { accept: 'application/json' },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new FeedError(`${name}: HTTP ${response.status}`);
    }
    return { ok: true, data: parse(await response.json()) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`ERCOT ${name} feed unavailable: ${message}`);
    return { ok: false, error: message };
  }
}

export async function loadErcot() {
  const [prices, supplyDemand, fuelMix] = await Promise.all([
    readFeed('system-wide-prices', parsePrices),
    readFeed('supply-demand', parseSupplyDemand),
    readFeed('fuel-mix', parseFuelMix),
  ]);
  return { prices, supplyDemand, fuelMix };
}
