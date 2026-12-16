import type { GridSnapshot } from '@/types/market';
import { formatClock, formatMegawatts } from '@/lib/format';

interface ForecastPanelProps {
  grid: GridSnapshot | null;
}

export function ForecastPanel({ grid }: ForecastPanelProps) {
  if (!grid) {
    return <p className="nous-muted px-5 py-10 text-center">ERCOT grid data is unavailable right now.</p>;
  }

  return (
    <div className="h-full overflow-auto">
      <table className="min-w-full text-xs sm:text-sm">
        <caption className="nous-muted px-3 py-2.5 text-left text-[11px] sm:text-xs">
          ERCOT forecast for the rest of today. Margin is available capacity minus demand.
        </caption>
        <thead className="sticky top-0 z-[1] bg-surface">
          <tr className="border-b border-primary/30 text-left">
            <th scope="col" className="label-caps px-3 py-2.5">
              HE
            </th>
            <th scope="col" className="label-caps px-3 py-2.5 text-right">
              Demand
            </th>
            <th scope="col" className="label-caps hidden px-3 py-2.5 text-right sm:table-cell">
              Available
            </th>
            <th scope="col" className="label-caps px-3 py-2.5 text-right">
              Margin
            </th>
          </tr>
        </thead>
        <tbody>
          {grid.outlook.map((hour, index) => (
            <tr key={hour.end} className={index % 2 === 0 ? 'nous-tint-3' : undefined}>
              <td className="px-3 py-2">{formatClock(hour.end)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatMegawatts(hour.demand)}</td>
              <td className="hidden px-3 py-2 text-right tabular-nums sm:table-cell">
                {formatMegawatts(hour.available)}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {formatMegawatts(hour.available - hour.demand)}
              </td>
            </tr>
          ))}
          {grid.outlook.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-3 py-10 text-center nous-muted">
                No forecast hours left today.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
