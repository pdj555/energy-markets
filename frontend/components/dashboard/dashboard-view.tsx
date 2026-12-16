'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { MarketSnapshot } from '@/types/market';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteNav } from '@/components/layout/site-nav';
import { ControlBar } from '@/components/dashboard/control-bar';
import { ForecastPanel } from '@/components/dashboard/forecast-panel';
import { InsightsPanel } from '@/components/dashboard/insights-panel';
import { MarketGrid } from '@/components/dashboard/market-grid';
import { MarketSpotlight } from '@/components/dashboard/market-spotlight';
import { NousSection } from '@/components/ui/nous-section';

const PriceChart = dynamic(
  () => import('@/components/dashboard/price-chart').then(mod => mod.PriceChart),
  {
    ssr: false,
    loading: () => <p className="label-caps py-12 text-center">Loading chart…</p>,
  }
);

export const DEFAULT_POINT = 'HB_HUBAVG';

interface DashboardViewProps {
  snapshot: MarketSnapshot;
}

export function DashboardView({ snapshot }: DashboardViewProps) {
  const [selectedCode, setSelectedCode] = useState(DEFAULT_POINT);
  const selected = snapshot.points.find(p => p.code === selectedCode) ?? snapshot.points[0]!;
  const others = snapshot.points.filter(p => p.code !== selected.code);

  return (
    <DashboardShell>
      <SiteNav updatedAt={snapshot.updatedAt} />

      <NousSection title="Settlement point">
        <ControlBar points={snapshot.points} selected={selected.code} onSelect={setSelectedCode} />
      </NousSection>

      <main className="flex flex-1 flex-col gap-3 sm:gap-4">
        <NousSection id="prices" title="Real-time">
          <MarketSpotlight point={selected} grid={snapshot.grid} mix={snapshot.mix} />
        </NousSection>

        <NousSection title="Hubs and load zones">
          <MarketGrid points={others} onSelect={setSelectedCode} />
        </NousSection>

        <div className="grid grid-cols-1 gap-3 sm:gap-4 xl:grid-cols-3">
          <NousSection
            id="today"
            title="Today, 15-minute intervals"
            className="xl:col-span-2"
            contentClassName="h-[420px]"
          >
            <PriceChart
              intervals={snapshot.intervals}
              point={selected}
              demand={snapshot.grid?.demandSeries ?? null}
            />
          </NousSection>
          <NousSection id="grid" title="Grid outlook" flush contentClassName="h-[420px]">
            <ForecastPanel grid={snapshot.grid} />
          </NousSection>
        </div>

        <NousSection title="Today">
          <InsightsPanel point={selected} grid={snapshot.grid} mix={snapshot.mix} />
        </NousSection>
      </main>

      <SiteFooter updatedAt={snapshot.updatedAt} />
    </DashboardShell>
  );
}
