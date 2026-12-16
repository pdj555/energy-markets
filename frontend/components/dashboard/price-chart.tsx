'use client';

import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js';
import type { PointSummary } from '@/types/market';
import { chartColor, readCssColor } from '@/lib/chart-theme';
import { formatClock, formatMegawatts, formatPrice } from '@/lib/format';
import { useTheme } from '@/lib/hooks/use-theme';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

interface PriceChartProps {
  intervals: number[];
  point: PointSummary;
  /** System demand aligned with `intervals`, or null when the grid feed is unavailable. */
  demand: (number | null)[] | null;
}

const MONO = { family: 'var(--font-mono)', weight: 'bold' } as const;

export function PriceChart({ intervals, point, demand }: PriceChartProps) {
  const { isDark } = useTheme();

  const chartData = useMemo<ChartData<'line', (number | null)[]>>(() => {
    // Prices settle per interval, so each value is drawn across the interval it closes.
    const datasets: ChartData<'line', (number | null)[]>['datasets'] = [
      {
        label: 'Real-time ($/MWh)',
        data: point.realTimeSeries,
        borderColor: chartColor('primary'),
        stepped: 'before',
        pointRadius: 0,
        borderWidth: 2,
        yAxisID: 'y',
      },
      {
        label: 'Day-ahead ($/MWh)',
        data: point.dayAheadSeries,
        borderColor: chartColor('primary', 0.5),
        borderDash: [5, 4],
        stepped: 'before',
        pointRadius: 0,
        borderWidth: 1.5,
        yAxisID: 'y',
      },
    ];
    if (demand) {
      datasets.push({
        label: 'Demand (MW)',
        data: demand,
        borderColor: chartColor('grid'),
        pointRadius: 0,
        borderWidth: 1.5,
        yAxisID: 'y1',
      });
    }
    return { labels: intervals.map(formatClock), datasets };
    // isDark re-reads theme colors when the theme changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervals, point, demand, isDark]);

  const options = useMemo<ChartOptions<'line'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: chartColor('primary'), boxWidth: 10, font: { size: 11, ...MONO }, padding: 16 },
        },
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: readCssColor('--color-tooltip-bg'),
          titleColor: readCssColor('--color-tooltip-text'),
          bodyColor: readCssColor('--color-tooltip-text'),
          borderColor: chartColor('primary'),
          borderWidth: 2,
          titleFont: { size: 11, ...MONO },
          bodyFont: { size: 12, ...MONO },
          padding: 10,
          callbacks: {
            title: items => `Interval ending ${items[0]?.label ?? ''} CT`,
            label: item =>
              item.dataset.yAxisID === 'y1'
                ? `Demand ${formatMegawatts(item.parsed.y)}`
                : `${item.datasetIndex === 0 ? 'Real-time' : 'Day-ahead'} ${formatPrice(item.parsed.y)}`,
          },
        },
      },
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          ticks: { color: chartColor('primary'), maxRotation: 0, autoSkip: true, maxTicksLimit: 8, font: MONO },
          grid: { color: chartColor('grid', 0.2) },
          border: { color: chartColor('grid', 0.35) },
        },
        y: {
          position: 'left',
          ticks: { color: chartColor('primary'), callback: value => `$${value}`, font: MONO },
          grid: { color: chartColor('grid', 0.2) },
          border: { color: chartColor('grid', 0.35) },
        },
        y1: {
          display: demand !== null,
          position: 'right',
          ticks: { color: chartColor('primary'), callback: value => `${Number(value) / 1000}k`, font: MONO },
          grid: { drawOnChartArea: false },
          border: { color: chartColor('grid', 0.35) },
        },
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [demand, isDark]
  );

  return (
    <div className="flex h-full min-h-[320px] flex-col">
      <div className="flex items-baseline justify-between gap-4 nous-divider-strong pb-3">
        <span className="label-caps">{point.code}</span>
        <span className="nous-muted truncate text-right text-xs sm:text-sm">
          Real-time vs day-ahead, ERCOT demand
        </span>
      </div>
      <div className="mt-3 min-h-0 flex-1">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}
