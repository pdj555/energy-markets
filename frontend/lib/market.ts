import { POINTS, type FuelMixFeed, type PriceRow, type PricesFeed, type SupplyDemandFeed } from '@/lib/ercot';
import { hourEnding } from '@/lib/format';
import type { GridSnapshot, MarketSnapshot, MixSnapshot, PointSummary, PriceAt } from '@/types/market';

const HOUR = 3_600_000;
const QUARTER = 900_000;

interface OperatingDay {
  start: number;
  end: number;
  intervals: number[];
  dayAhead: PricesFeed['dayAhead'];
}

/**
 * Picks the operating day of the latest real-time interval. Day-ahead hours define the
 * day, so 23- and 25-hour days around daylight saving time come out right.
 */
function operatingDay(prices: PricesFeed): OperatingDay {
  const days: PricesFeed['dayAhead'][] = [];
  for (const row of prices.dayAhead) {
    if (row.hourEnding === 1 || days.length === 0) days.push([]);
    days[days.length - 1]!.push(row);
  }

  const latest = prices.realTime.at(-1)?.end;
  const covers = (day: PricesFeed['dayAhead']) =>
    latest !== undefined && latest > day[0]!.end - HOUR && latest <= day[day.length - 1]!.end;
  const dayAhead = latest === undefined ? days[0] : days.find(covers);

  if (!dayAhead) {
    // No day-ahead hours for this day: fall back to the real-time intervals alone.
    const intervals = prices.realTime.map(row => row.end);
    return { start: (intervals[0] ?? 0) - QUARTER, end: intervals.at(-1) ?? 0, intervals, dayAhead: [] };
  }

  const intervals = dayAhead.flatMap(row => [3, 2, 1, 0].map(q => row.end - q * QUARTER));
  return { start: dayAhead[0]!.end - HOUR, end: dayAhead[dayAhead.length - 1]!.end, intervals, dayAhead };
}

function summarize(
  point: (typeof POINTS)[number],
  realTime: PriceRow[],
  day: OperatingDay
): PointSummary {
  const dayAheadByHour = new Map(day.dayAhead.map(row => [row.end, row.prices[point.key]]));
  const realTimeByEnd = new Map(realTime.map(row => [row.end, row.prices[point.key]]));

  const published: PriceAt[] = realTime.flatMap(row => {
    const price = row.prices[point.key];
    return price === null ? [] : [{ price, at: row.end }];
  });
  const prices = published.map(p => p.price);
  const latest = published.at(-1) ?? null;
  const dayAhead = latest ? (dayAheadByHour.get(hourEnding(latest.at)) ?? null) : null;

  const average = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
  const stdDev =
    average === null
      ? null
      : Math.sqrt(prices.reduce((sum, p) => sum + (p - average) ** 2, 0) / prices.length);
  const pick = (better: (a: number, b: number) => boolean) =>
    published.reduce<PriceAt | null>((best, p) => (best && !better(p.price, best.price) ? best : p), null);

  const dayAheadPrices = day.dayAhead.flatMap(row => {
    const price = row.prices[point.key];
    return price === null ? [] : [price];
  });

  return {
    code: point.code,
    name: point.name,
    kind: point.kind,
    realTime: latest,
    dayAhead,
    spread: latest && dayAhead !== null ? latest.price - dayAhead : null,
    average,
    stdDev,
    high: pick((a, b) => a > b),
    low: pick((a, b) => a < b),
    intervals: published.length,
    negativeIntervals: prices.filter(p => p < 0).length,
    intervalsAboveDayAhead: published.filter(p => {
      const da = dayAheadByHour.get(hourEnding(p.at));
      return da !== undefined && da !== null && p.price > da;
    }).length,
    dayAheadAverage: dayAheadPrices.length
      ? dayAheadPrices.reduce((a, b) => a + b, 0) / dayAheadPrices.length
      : null,
    negativeDayAheadHours: dayAheadPrices.filter(p => p < 0).length,
    realTimeSeries: day.intervals.map(end => realTimeByEnd.get(end) ?? null),
    dayAheadSeries: day.intervals.map(end => dayAheadByHour.get(hourEnding(end)) ?? null),
  };
}

function gridSnapshot(feed: SupplyDemandFeed, day: OperatingDay): GridSnapshot | null {
  const inDay = feed.rows.filter(row => row.end > day.start && row.end <= day.end);
  const actual = inDay.filter(row => !row.forecast);
  const latest = actual.at(-1);
  if (!latest) return null;

  const peak = actual.reduce((best, row) => (row.demand > best.demand ? row : best));
  const actualByEnd = new Map(actual.map(row => [row.end, row.demand]));

  return {
    updatedAt: feed.lastUpdated,
    at: latest.end,
    demand: latest.demand,
    capacity: latest.capacity,
    peak: { mw: peak.demand, at: peak.end },
    outlook: inDay.flatMap(row =>
      row.forecast && row.available !== null && row.end > latest.end && row.end % HOUR === 0
        ? [{ end: row.end, demand: row.demand, available: row.available }]
        : []
    ),
    demandSeries: day.intervals.map(end => actualByEnd.get(end) ?? null),
  };
}

function mixSnapshot(feed: FuelMixFeed, day: OperatingDay): MixSnapshot | null {
  const inDay = feed.intervals.filter(row => row.end > day.start && row.end <= day.end && row.total > 0);
  const latest = inDay.at(-1);
  if (!latest) return null;

  const share = (rows: typeof inDay) =>
    (100 * rows.reduce((sum, row) => sum + row.wind + row.solar, 0)) /
    rows.reduce((sum, row) => sum + row.total, 0);

  return {
    updatedAt: feed.lastUpdated,
    at: latest.end,
    windSolarNow: share([latest]),
    windSolarToday: share(inDay),
  };
}

export function buildSnapshot(
  prices: PricesFeed,
  supplyDemand: SupplyDemandFeed | null,
  fuelMix: FuelMixFeed | null
): MarketSnapshot {
  const day = operatingDay(prices);
  const realTime = prices.realTime.filter(row => row.end > day.start && row.end <= day.end);

  return {
    updatedAt: prices.lastUpdated,
    latestInterval: realTime.at(-1)?.end ?? null,
    intervals: day.intervals,
    points: POINTS.map(point => summarize(point, realTime, day)),
    grid: supplyDemand ? gridSnapshot(supplyDemand, day) : null,
    mix: fuelMix ? mixSnapshot(fuelMix, day) : null,
  };
}
