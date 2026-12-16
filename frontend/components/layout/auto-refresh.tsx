'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Server-renders the page again every minute and on tab focus, so an open tab keeps up with ERCOT. */
export function AutoRefresh({ everyMs = 60_000 }: { everyMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    const id = window.setInterval(refresh, everyMs);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router, everyMs]);

  return null;
}
