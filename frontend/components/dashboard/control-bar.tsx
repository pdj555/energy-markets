import type { PointSummary } from '@/types/market';
import { SelectField } from '@/components/ui/primitives';

interface ControlBarProps {
  points: PointSummary[];
  selected: string;
  onSelect: (code: string) => void;
}

const KIND_LABEL = { hub: 'Hub', zone: 'Load zone' } as const;

export function ControlBar({ points, selected, onSelect }: ControlBarProps) {
  return (
    <SelectField
      id="point"
      label="Hub or load zone"
      value={selected}
      onChange={onSelect}
      hint="ERCOT settlement point prices in $/MWh. Times are Central."
      options={points.map(point => ({
        value: point.code,
        label: `${point.code} · ${KIND_LABEL[point.kind]} · ${point.name}`,
      }))}
    />
  );
}
