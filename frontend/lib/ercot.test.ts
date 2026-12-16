import { afterEach, describe, expect, it, vi } from 'vitest';
import { fixture } from '@/test/fixtures';
import { FeedError, loadErcot, parseErcotTime, parseFuelMix, parsePrices, parseSupplyDemand } from '@/lib/ercot';

const CT_0600 = Date.UTC(2026, 11, 16, 12, 0);

describe('parseErcotTime', () => {
  it('reads the offset ERCOT writes', () => {
    expect(parseErcotTime('2026-12-16 06:00:00-0600')).toBe(CT_0600);
    expect(parseErcotTime('2026-07-01 06:00:00-0500')).toBe(Date.UTC(2026, 6, 1, 11, 0));
  });

  it('rejects anything else', () => {
    expect(() => parseErcotTime('2026-12-16T06:00:00Z')).toThrow(FeedError);
    expect(() => parseErcotTime(1797422400000)).toThrow(FeedError);
  });
});

describe('recorded ERCOT feeds', () => {
  it('parses system-wide prices', () => {
    const feed = parsePrices(fixture('system-wide-prices'));
    expect(feed.lastUpdated).toBe(parseErcotTime('2026-12-16 06:02:00-0600'));
    expect(feed.realTime).toHaveLength(24);
    expect(feed.dayAhead).toHaveLength(24);
    expect(feed.realTime.at(-1)).toMatchObject({ end: CT_0600, prices: { hbHubAvg: 22.55, hbPan: 5.36 } });
    expect(feed.dayAhead[5]).toMatchObject({ hourEnding: 6, end: CT_0600, prices: { hbHubAvg: 26.01 } });
  });

  it('parses supply and demand', () => {
    const feed = parseSupplyDemand(fixture('supply-demand'));
    const actual = feed.rows.filter(row => !row.forecast);
    expect(feed.rows).toHaveLength(289);
    expect(actual.at(-1)).toEqual({ end: CT_0600, demand: 61229, capacity: 84244, available: null, forecast: false });
  });

  it('parses the fuel mix, counting storage only when it discharges', () => {
    const feed = parseFuelMix(fixture('fuel-mix'));
    const latest = feed.intervals.at(-1)!;
    expect(feed.intervals).toHaveLength(288 + 73);
    expect(latest.end).toBe(CT_0600);
    expect(latest.wind).toBeCloseTo(25956.97, 2);
    expect(latest.total).toBeCloseTo(61121.48, 2);
  });
});

describe('validation', () => {
  const prices = () => structuredClone(fixture('system-wide-prices')) as { rtSppData: Record<string, unknown>[] };

  it('rejects a price that is not a number', () => {
    const json = prices();
    json.rtSppData[0]!.hbHubAvg = '18.63';
    expect(() => parsePrices(json)).toThrow('prices.rtSppData[0].hbHubAvg: expected a number');
  });

  it('keeps a blank price blank instead of filling it', () => {
    const json = prices();
    json.rtSppData[0]!.hbHubAvg = null;
    expect(parsePrices(json).realTime[0]!.prices.hbHubAvg).toBeNull();
  });

  it('rejects a missing interval', () => {
    const json = prices();
    delete json.rtSppData[3]!.interval;
    expect(() => parsePrices(json)).toThrow('prices.rtSppData[3].interval');
  });
});

describe('loadErcot', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reports each failed feed without hiding the others', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(global, 'fetch').mockImplementation(async input => {
      const url = String(input);
      if (url.endsWith('/system-wide-prices.json')) return Response.json(fixture('system-wide-prices'));
      if (url.endsWith('/supply-demand.json')) return new Response('busy', { status: 503 });
      return Response.json({ data: 'not a fuel mix' });
    });

    const { prices, supplyDemand, fuelMix } = await loadErcot();
    expect(prices.ok).toBe(true);
    expect(supplyDemand).toEqual({ ok: false, error: 'supply-demand: HTTP 503' });
    expect(fuelMix).toEqual({ ok: false, error: 'fuelMix.data: expected an object' });
  });
});
