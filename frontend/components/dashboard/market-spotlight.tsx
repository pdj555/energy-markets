import type { GridSnapshot, MixSnapshot, PointSummary } from '@/types/market';
import { formatClock, formatMegawatts, formatPercent, formatPrice, hourEnding } from '@/lib/format';
import { PriceChange } from '@/components/ui/price-change';
import { StatCell } from '@/components/ui/stat-cell';

interface MarketSpotlightProps {
  point: PointSummary;
  grid: GridSnapshot | null;
  mix: MixSnapshot | null;
}

export function MarketSpotlight({ point, grid, mix }: MarketSpotlightProps) {
  const at = point.realTime?.at;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end nous-divider-strong pb-5">
        <div>
          <p className="label-caps">{point.code}</p>
          <p className="mt-2 text-xl leading-tight sm:text-2xl">{point.name}</p>
          <p className="nous-muted mt-2 text-xs sm:text-sm">
            {point.kind === 'hub' ? 'Trading hub' : 'Load zone'} · ERCOT
          </p>
        </div>
        <div className="lg:text-right">
          <p className="label-caps">
            Real-time{at === undefined ? '' : ` · interval ending ${formatClock(at)} CT`}
          </p>
          <p className="metric-value mt-2">
            {formatPrice(point.realTime?.price ?? null)}
            <span className="nous-muted text-sm sm:text-base"> /MWh</span>
          </p>
          <PriceChange value={point.spread} suffix=" vs day-ahead" className="mt-2 text-sm" />
        </div>
      </div>

      <div className="nous-stat-grid">
        <StatCell
          label={at === undefined ? 'Day-ahead' : `Day-ahead · HE ${formatClock(hourEnding(at))}`}
          value={formatPrice(point.dayAhead)}
          emphasize
        />
        <StatCell label="Today's average" value={formatPrice(point.average)} emphasize />
        <StatCell label="ERCOT demand" value={formatMegawatts(grid?.demand ?? null)} emphasize />
        <StatCell label="Wind and solar" value={formatPercent(mix?.windSolarNow ?? null)} emphasize />
      </div>
    </div>
  );
}
