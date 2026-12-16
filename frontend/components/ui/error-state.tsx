import { NousSection } from '@/components/ui/nous-section';

interface ErrorStateProps {
  detail: string;
}

export function ErrorState({ detail }: ErrorStateProps) {
  return (
    <NousSection title="ERCOT data unavailable">
      <div className="space-y-3 py-4 text-center">
        <p>ERCOT&apos;s public price feed could not be read, so there is nothing honest to show.</p>
        <p className="nous-muted text-xs sm:text-sm">{detail}</p>
        <p className="nous-muted text-xs sm:text-sm">This page tries again every 5 minutes.</p>
      </div>
    </NousSection>
  );
}
