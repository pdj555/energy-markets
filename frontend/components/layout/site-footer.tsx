import { ERCOT_DASHBOARDS_URL } from '@/lib/ercot';
import { formatStamp } from '@/lib/format';

export function SiteFooter({ updatedAt }: { updatedAt?: number }) {
  return (
    <footer className="mt-6 border-t border-primary/30 pt-6 sm:mt-8 sm:pt-8">
      <p className="nous-muted text-center text-[11px] uppercase tracking-[0.14em] sm:text-xs">
        Source:{' '}
        <a href={ERCOT_DASHBOARDS_URL} className="nous-link" target="_blank" rel="noreferrer">
          ERCOT public dashboards
        </a>
        {updatedAt === undefined ? null : <> · updated {formatStamp(updatedAt)}</>} · Not affiliated
        with ERCOT · MIT
      </p>
    </footer>
  );
}
