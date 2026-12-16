'use client';

import { formatClock } from '@/lib/format';
import { useNow } from '@/lib/hooks/use-now';
import { StatusPill } from '@/components/ui/primitives';
import { ThemeToggle } from '@/components/ui/theme-toggle';

/** ERCOT publishes prices every 15 minutes and this site caches for 5; older than this means refreshes are failing. */
export const STALE_AFTER_MS = 45 * 60_000;

const LINKS = [
  { href: '#prices', label: 'Prices' },
  { href: '#today', label: 'Today' },
  { href: '#grid', label: 'Grid' },
] as const;

interface SiteNavProps {
  updatedAt: number;
}

export function SiteNav({ updatedAt }: SiteNavProps) {
  const now = useNow();
  const stale = now !== null && now - updatedAt > STALE_AFTER_MS;
  const label = `${stale ? 'Stale since' : 'Updated'} ${formatClock(updatedAt)} CT`;

  return (
    <header className="relative pb-2 pt-3">
      <div className="absolute left-0 top-4 z-10 w-full -translate-y-1/2 px-2 sm:px-4">
        <div className="flex items-center justify-between gap-3 bg-backdrop sm:gap-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span className="nous-muted hidden truncate text-[11px] sm:inline sm:text-xs">
              ERCOT · public market data
            </span>
            <ThemeToggle />
          </div>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
            {LINKS.map(link => (
              <a key={link.href} href={link.href} className="nous-link text-[11px] sm:text-xs">
                {link.label}
              </a>
            ))}
          </nav>
          <StatusPill label={label} active={now !== null && !stale} />
        </div>
      </div>
      <div className="nous-frame overflow-visible px-5 pb-8 pt-7 sm:px-8 sm:pb-10 sm:pt-8">
        <p className="label-caps mb-4 sm:mb-5">Texas wholesale power, today</p>
        <h1 className="nous-display max-w-full">Energy Markets</h1>
      </div>
    </header>
  );
}
