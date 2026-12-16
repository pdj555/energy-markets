import { describe, expect, it } from 'vitest';
import { fixture } from '@/test/fixtures';
import { parseErcotTime, parseFuelMix, parsePrices, parseSupplyDemand } from '@/lib/ercot';
import { buildSnapshot } from '@/lib/market';

const t = (stamp: string) => parseErcotTime(`2026-12-16 ${stamp}:00-0600`);
const prices = () => parsePrices(fixture('system-wide-prices'));
const snapshot = () =>
  buildSnapshot(prices(), parseSupplyDemand(fixture('supply-demand')), parseFuelMix(fixture('fuel-mix')));
const point = (code: string) => snapshot().points.find(p => p.code === code)!;

describe('buildSnapshot', () => {
  it('lays out the full operating day in 15-minute intervals', () => {
    const { intervals, latestInterval } = snapshot();
    expect(intervals).toHaveLength(96);
    expect(intervals[0]).toBe(t('00:15'));
    expect(intervals.at(-1)).toBe(parseErcotTime('2026-12-17 00:00:00-0600'));
    expect(latestInterval).toBe(t('06:00'));
  });

  it('pairs the latest real-time price with the day-ahead price for its hour', () => {
    const hub = point('HB_HUBAVG');
    expect(hub.realTime).toEqual({ price: 22.55, at: t('06:00') });
    expect(hub.dayAhead).toBe(26.01);
    expect(hub.spread).toBeCloseTo(-3.46, 10);
    expect(hub.intervals).toBe(24);
    expect(hub.average).toBeCloseTo(18.695, 10);
    expect(hub.high?.price).toBe(23.29);
    expect(hub.low?.price).toBe(16.66);
  });

  it('counts negative prices without smoothing them away', () => {
    const pan = point('HB_PAN');
    expect(pan.negativeIntervals).toBe(12);
    expect(pan.negativeDayAheadHours).toBe(9);
    expect(pan.low?.price).toBe(-0.12);
  });

  it('leaves unpublished intervals empty and never invents them', () => {
    const hub = point('HB_HUBAVG');
    expect(hub.realTimeSeries.filter(v => v !== null)).toHaveLength(24);
    expect(hub.realTimeSeries[24]).toBeNull();
    expect(hub.dayAheadSeries.every(v => v !== null)).toBe(true);
    // Each day-ahead hour covers its four intervals.
    expect(hub.dayAheadSeries.slice(20, 24)).toEqual([26.01, 26.01, 26.01, 26.01]);
  });

  it('reads grid conditions and the rest-of-day outlook', () => {
    const { grid } = snapshot();
    expect(grid).toMatchObject({ at: t('06:00'), demand: 61229, capacity: 84244 });
    expect(grid?.peak).toEqual({ mw: 61229, at: t('06:00') });
    expect(grid?.outlook[0]).toEqual({ end: t('07:00'), demand: 62173, available: 93432 });
    expect(grid?.outlook.at(-1)?.end).toBe(parseErcotTime('2026-12-17 00:00:00-0600'));
    expect(grid?.demandSeries[23]).toBe(61229);
    expect(grid?.demandSeries[24]).toBeNull();
  });

  it('reports the wind and solar share of generation', () => {
    expect(snapshot().mix?.windSolarNow).toBeCloseTo(42.468, 3);
  });

  it('degrades to prices only when the other feeds are missing', () => {
    const only = buildSnapshot(prices(), null, null);
    expect(only.grid).toBeNull();
    expect(only.mix).toBeNull();
    expect(only.points).toHaveLength(15);
  });
});
