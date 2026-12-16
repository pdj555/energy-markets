import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { DashboardView } from '@/components/dashboard/dashboard-view';
import { AutoRefresh } from '@/components/layout/auto-refresh';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { SiteFooter } from '@/components/layout/site-footer';
import { ErrorState } from '@/components/ui/error-state';
import { loadErcot } from '@/lib/ercot';
import { buildSnapshot } from '@/lib/market';

// Rebuild at most every 5 minutes; matches the feed cache in lib/ercot.ts.
export const revalidate = 300;

export default async function HomePage() {
  const { prices, supplyDemand, fuelMix } = await loadErcot();

  if (!prices.ok) {
    // Past the build, throwing keeps the last good page cached and retries on the next request.
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) {
      throw new Error(`ERCOT prices unavailable: ${prices.error}`);
    }
    return (
      <DashboardShell>
        <ErrorState detail={prices.error} />
        <SiteFooter />
        <AutoRefresh />
      </DashboardShell>
    );
  }

  const snapshot = buildSnapshot(
    prices.data,
    supplyDemand.ok ? supplyDemand.data : null,
    fuelMix.ok ? fuelMix.data : null
  );
  return (
    <>
      <DashboardView snapshot={snapshot} />
      <AutoRefresh />
    </>
  );
}
