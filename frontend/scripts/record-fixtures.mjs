// Re-records the ERCOT responses the tests run against. Tests never touch the network.
import { writeFile } from 'node:fs/promises';

const base = 'https://www.ercot.com/api/1/services/read/dashboards';

for (const name of ['system-wide-prices', 'supply-demand', 'fuel-mix']) {
  const response = await fetch(`${base}/${name}.json`, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const body = await response.text();
  JSON.parse(body);
  await writeFile(new URL(`../test/fixtures/${name}.json`, import.meta.url), body);
  console.log(`${name}: ${body.length} bytes`);
}
