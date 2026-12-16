import { cn } from '@/lib/cn';
import type { PointSummary } from '@/types/market';
import { formatPrice } from '@/lib/format';
import { PriceChange } from '@/components/ui/price-change';

interface MarketGridProps {
  points: PointSummary[];
  onSelect: (code: string) => void;
}

export function MarketGrid({ points, onSelect }: MarketGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {points.map(point => (
        <button
          key={point.code}
          type="button"
          onClick={() => onSelect(point.code)}
          className={cn(
            'nous-frame p-4 text-left transition duration-200 sm:p-5',
            'hover:nous-tint-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
          )}
        >
          <div className="flex items-start justify-between gap-3 sm:nous-divider sm:pb-3">
            <div className="min-w-0">
              <p className="label-caps">{point.code}</p>
              <p className="mt-1 truncate">{point.name}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="tabular-nums">{formatPrice(point.realTime?.price ?? null)}</p>
              <PriceChange value={point.spread} suffix=" DA" className="text-xs" />
            </div>
          </div>
          <div className="mt-3 hidden grid-cols-2 gap-x-4 gap-y-2 sm:grid">
            <GridStat label="Day-ahead" value={formatPrice(point.dayAhead)} />
            <GridStat label="Avg" value={formatPrice(point.average)} />
            <GridStat label="High" value={formatPrice(point.high?.price ?? null)} />
            <GridStat label="Below $0" value={`${point.negativeIntervals} of ${point.intervals}`} />
          </div>
        </button>
      ))}
    </div>
  );
}

function GridStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="spec-row py-1.5">
      <span className="label-caps">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
