import { cn } from '@/lib/cn';
import { formatSignedPrice } from '@/lib/format';

interface PriceChangeProps {
  /** A $/MWh difference; null when one side is missing. */
  value: number | null;
  suffix?: string;
  className?: string;
}

export function PriceChange({ value, suffix = '', className }: PriceChangeProps) {
  return (
    <p className={cn('tabular-nums', value !== null && value < 0 ? 'text-negative' : 'text-primary', className)}>
      {formatSignedPrice(value)}
      {suffix}
    </p>
  );
}
