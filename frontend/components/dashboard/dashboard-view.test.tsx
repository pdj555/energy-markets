import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/page';
import { fixture } from '@/test/fixtures';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
// Ten minutes after the recorded feeds' 06:02 CT update, so the page reads as fresh on any date.
vi.mock('@/lib/hooks/use-now', () => ({ useNow: () => Date.parse('2026-12-16T06:12:00-06:00') }));

function serveFeeds(fail: string[] = []) {
  vi.spyOn(global, 'fetch').mockImplementation(async input => {
    const name = String(input).split('/').at(-1)!.replace('.json', '');
    if (fail.includes(name)) return new Response('unavailable', { status: 503 });
    return Response.json(fixture(name as 'system-wide-prices'));
  });
}

describe('home page', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('shows real ERCOT prices with their source and time', async () => {
    serveFeeds();
    render(await HomePage());

    expect(screen.getByRole('heading', { name: 'Energy Markets' })).toBeInTheDocument();
    const spotlight = screen.getByRole('region', { name: 'Real-time' });
    expect(within(spotlight).getByText('HB_HUBAVG')).toBeInTheDocument();
    expect(within(spotlight).getByText('$22.55')).toBeInTheDocument();
    expect(within(spotlight).getByText('-$3.46 vs day-ahead')).toBeInTheDocument();
    expect(within(spotlight).getByText('61,229 MW')).toBeInTheDocument();
    expect(screen.getByText('Updated 06:02 CT')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ERCOT public dashboards' })).toHaveAttribute(
      'href',
      'https://www.ercot.com/gridmktinfo/dashboards'
    );
    expect(await screen.findByTestId('mock-line-chart')).toHaveAttribute('data-point-count', '96');
  });

  it('switches the detail view to another hub', async () => {
    serveFeeds();
    render(await HomePage());

    fireEvent.change(screen.getByLabelText('Hub or load zone'), { target: { value: 'HB_PAN' } });
    const spotlight = screen.getByRole('region', { name: 'Real-time' });
    expect(within(spotlight).getByText('Panhandle')).toBeInTheDocument();
    expect(within(spotlight).getByText('$5.36')).toBeInTheDocument();
    expect(screen.getByText('Real-time cleared below $0 in 12 of 24 intervals.')).toBeInTheDocument();
  });

  it('keeps prices up when only the grid feeds fail', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    serveFeeds(['supply-demand', 'fuel-mix']);
    render(await HomePage());

    expect(screen.getByText('ERCOT grid data is unavailable right now.')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Real-time' })).getByText('$22.55')).toBeInTheDocument();
  });

  it('fails the refresh when prices cannot be read, so the last good page stays up', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    serveFeeds(['system-wide-prices']);
    await expect(HomePage()).rejects.toThrow('system-wide-prices: HTTP 503');
  });

  it('says so plainly when a build has no good prices to show', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    serveFeeds(['system-wide-prices']);
    render(await HomePage());

    expect(screen.getByRole('heading', { name: 'ERCOT data unavailable' })).toBeInTheDocument();
    expect(screen.getByText('system-wide-prices: HTTP 503')).toBeInTheDocument();
    expect(screen.queryByText(/\$\d/)).not.toBeInTheDocument();
  });
});
