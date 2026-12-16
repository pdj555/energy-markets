import type { GridSnapshot, MixSnapshot, PointSummary, PriceAt } from '@/types/market';
import { MISSING, formatClock, formatMegawatts, formatPercent, formatPrice } from '@/lib/format';
import { StatCell } from '@/components/ui/stat-cell';

interface InsightsPanelProps {
  point: PointSummary;
  grid: GridSnapshot | null;
  mix: MixSnapshot | null;
}

function priceWithTime(value: PriceAt | null): string {
  return value ? `${formatPrice(value.price)} · ${formatClock(value.at)}` : MISSING;
}

export function InsightsPanel({ point, grid, mix }: InsightsPanelProps) {
  const metrics = [
    { label: 'Real-time average', value: formatPrice(point.average) },
    { label: 'Day-ahead average', value: formatPrice(point.dayAheadAverage) },
    { label: 'Real-time high', value: priceWithTime(point.high) },
    { label: 'Real-time low', value: priceWithTime(point.low) },
    { label: 'Volatility σ', value: formatPrice(point.stdDev) },
    {
      label: 'Peak demand so far',
      value: grid ? `${formatMegawatts(grid.peak.mw)} · ${formatClock(grid.peak.at)}` : MISSING,
    },
    { label: 'Wind and solar today', value: formatPercent(mix?.windSolarToday ?? null) },
  ];

  const notes = [
    `Real-time cleared below $0 in ${point.negativeIntervals} of ${point.intervals} intervals.`,
    `Real-time ran above day-ahead in ${point.intervalsAboveDayAhead} of ${point.intervals} intervals.`,
    ...(point.negativeDayAheadHours > 0
      ? [`Day-ahead is below $0 in ${point.negativeDayAheadHours} hours today.`]
      : []),
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="nous-metric-grid">
        {metrics.map(metric => (
          <StatCell key={metric.label} label={metric.label} value={metric.value} className="nous-metric-cell" />
        ))}
      </div>
      <aside className="border-l border-primary/30 pl-5 lg:min-h-full">
        <p className="label-caps">Notes · {point.code}</p>
        <ul className="mt-4 space-y-2.5">
          {notes.map(note => (
            <li key={note} className="nous-tint-4 flex items-start gap-3 rounded-sm px-3 py-2.5 text-xs sm:text-sm">
              <span className="mt-1 h-1.5 w-1.5 flex-none rounded-full bg-primary" aria-hidden />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
