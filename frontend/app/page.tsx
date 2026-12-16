import { DashboardView } from '@/components/dashboard/dashboard-view';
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
    return (
      <DashboardShell>
        <ErrorState detail={prices.error} />
        <SiteFooter />
      </DashboardShell>
    );
  }

  const snapshot = buildSnapshot(
    prices.data,
    supplyDemand.ok ? supplyDemand.data : null,
    fuelMix.ok ? fuelMix.data : null
  );
  return <DashboardView snapshot={snapshot} />;
}
