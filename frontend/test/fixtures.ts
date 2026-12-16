import { readFileSync } from 'node:fs';
import path from 'node:path';

// Real responses recorded from ERCOT's public dashboards on 2026-12-16 around 06:00 CT.
// Re-record with `pnpm fixtures`.
export function fixture(name: 'system-wide-prices' | 'supply-demand' | 'fuel-mix'): unknown {
  return JSON.parse(readFileSync(path.join(__dirname, 'fixtures', `${name}.json`), 'utf8'));
}
