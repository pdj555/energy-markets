'use client';

import { useSyncExternalStore } from 'react';

let now = Date.now();

function subscribe(onChange: () => void) {
  const id = window.setInterval(() => {
    now = Date.now();
    onChange();
  }, 30_000);
  return () => window.clearInterval(id);
}

/** Wall-clock time on the client, refreshed every 30 seconds; null while server rendering. */
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => null
  );
}
