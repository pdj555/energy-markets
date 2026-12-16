export type PointKind = 'hub' | 'zone';

/** A price in $/MWh at an interval end (epoch ms). */
export interface PriceAt {
  price: number;
  at: number;
}

export interface PointSummary {
  code: string;
  name: string;
  kind: PointKind;
  /** Latest published real-time price. */
  realTime: PriceAt | null;
  /** Day-ahead price for the hour that contains the latest real-time interval. */
  dayAhead: number | null;
  /** Real-time minus day-ahead, $/MWh. */
  spread: number | null;
  average: number | null;
  stdDev: number | null;
  high: PriceAt | null;
  low: PriceAt | null;
  /** Real-time intervals published so far today. */
  intervals: number;
  negativeIntervals: number;
  intervalsAboveDayAhead: number;
  dayAheadAverage: number | null;
  negativeDayAheadHours: number;
  /** Aligned with MarketSnapshot.intervals; null where ERCOT has not published a value. */
  realTimeSeries: (number | null)[];
  dayAheadSeries: (number | null)[];
}

export interface OutlookHour {
  end: number;
  demand: number;
  available: number;
}

export interface GridSnapshot {
  updatedAt: number;
  at: number;
  demand: number;
  capacity: number;
  peak: { mw: number; at: number };
  /** ERCOT's forecast for the remaining hours of the operating day. */
  outlook: OutlookHour[];
  /** Actual demand, aligned with MarketSnapshot.intervals. */
  demandSeries: (number | null)[];
}

export interface MixSnapshot {
  updatedAt: number;
  at: number;
  /** Wind and solar share of generation, percent. */
  windSolarNow: number;
  windSolarToday: number;
}

export interface MarketSnapshot {
  updatedAt: number;
  latestInterval: number | null;
  /** 15-minute interval ends across the operating day, epoch ms. */
  intervals: number[];
  points: PointSummary[];
  grid: GridSnapshot | null;
  mix: MixSnapshot | null;
}
