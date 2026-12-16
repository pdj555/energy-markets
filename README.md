# Energy Markets

Today's ERCOT wholesale power prices, read from ERCOT's public dashboards. Live at [energy-markets.pdj.dev](https://energy-markets.pdj.dev).

- Real-time and day-ahead settlement point prices for every ERCOT hub and load zone, in $/MWh.
- The spread between them, today's high and low, and the intervals that cleared below $0.
- System demand, committed capacity, ERCOT's forecast for the rest of the day, and the wind and solar share of generation.

The Next.js server reads three ERCOT feeds (`system-wide-prices`, `supply-demand`, `fuel-mix`), checks every field, and rebuilds the page at most every 5 minutes. If a refresh fails, the last good copy stays up and the page marks it stale after 45 minutes. With no good copy, the page says the data is unavailable. Nothing is interpolated or filled in. Times are Central.

## Run

Requires Node 24 and pnpm 11.

```bash
cd frontend && corepack enable && pnpm install && pnpm dev
```

## Verify

```bash
cd frontend && pnpm type-check && pnpm lint && pnpm test && pnpm build
```

Tests run against real ERCOT responses recorded in `frontend/test/fixtures` and never touch the network. `pnpm fixtures` records new ones.

Data from ERCOT. Not affiliated with ERCOT. MIT, see [LICENSE](LICENSE).
