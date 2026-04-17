# tradeinflation

Monorepo for the tradeinflation retail hedging product, aligned to the HIP-4 plan and built on Hyperliquid HIP-3 as the execution rail.

## Packages

| Package | Purpose |
|---|---|
| [`@tradeinflation/oracle`](packages/oracle) | Chain-agnostic commodity substrate: basket registry, free-feed providers (Yahoo, Stooq, FRED, World Bank), normalization, aggregation, scheduled poller. |
| [`@tradeinflation/hip3-market`](packages/hip3-market) | Hyperliquid HIP-3 adapter layer: oracle submitter, builder-fee, WS reconcile, market registry, key management. Vehicle mode in v1; venue mode gated by [ADR-008](docs/architecture/adr/ADR-008-hip3-market-venue-graduation.md). |
| [`@tradeinflation/app`](packages/app) | Retail hedging product. Composes oracle + hip3-market and adds the recommendation service. |

See [ADR-007](docs/architecture/adr/ADR-007-chain-edge-isolation.md) for the isolation contract between oracle and hip3-market.

## Run

```bash
npm install
npm run check     # chain-guard + tsc -b + per-package test tsconfig check
npm test          # runs every packages/*/test/**/*.test.ts
npm run dev       # boots @tradeinflation/app on :3000 with hot reload
npm run ingest    # standalone one-shot: seeds + executes + prints JSON
npm run seed      # HTTP-seeds a running server (default http://localhost:3000)
```

## Environment variables

| Variable | Purpose |
|---|---|
| `FRED_API_KEY` | Required only if any seeded spec uses `providerId=fred`. |
| `HIP3_KEY_ORACLE_SUBMITTER` | Local dev key for the oracle submitter signer (throws in production). |
| `HIP3_KEY_BUILDER_OPERATOR` | Local dev key for the builder-operator signer. |
| `HIP3_KEY_MARKET_DEPLOYER` | Local dev key for the market-deployer signer. |
| `HIP3_ALLOW_ENV_KEYS` | Set to `1` to allow env-var keys in `NODE_ENV=production` (not recommended). |
| `HIP3_PYTHON_BIN` | Python interpreter for the Python-sidecar submitter (default `python`). |
| `HIP3_PYTHON_SIDECAR_PATH` | Path to the Python sidecar script (default `scripts/hip3_python_sidecar.py`). |
| `HYPERLIQUID_WS_URL` | WS URL for the HyperliquidWsAdapter (default mainnet). |
| `TRADEINFLATION_BASE_URL` | Override base URL for `npm run seed` (default `http://localhost:3000`). |

## Topology

```
tradeinflation/
  packages/
    oracle/         # chain-agnostic, enforced by scripts/check-chain-guard.mjs
    hip3-market/    # Hyperliquid chain edge (vehicle mode in v1)
    app/            # retail product + recommendation layer
  scripts/
    run-tests.mjs           # workspace-wide test runner
    check-chain-guard.mjs   # zero-dep chain-edge isolation guard
    rewrite-at-imports.mjs  # one-shot helper kept for future package splits
  docs/
    architecture/adr/
      ADR-007-chain-edge-isolation.md
      ADR-008-hip3-market-venue-graduation.md
```

## Starter basket (shipped with `@tradeinflation/oracle`)

Eight specs across one region (`us`):

| Path | Provider | Symbol | Raw unit | Normalized |
|---|---|---|---|---|
| `us/grains/corn` | yahoo | `ZC=F` | cents_per_bu | kg |
| `us/grains/wheat` | yahoo | `ZW=F` | cents_per_bu | kg |
| `us/grains/soybean` | yahoo | `ZS=F` | cents_per_bu | kg |
| `us/livestock/cattle` | yahoo | `LE=F` | cents_per_lb | kg |
| `us/energy/wti` | yahoo | `CL=F` | usd_per_bbl | bbl |
| `us/metals/gold` | yahoo | `GC=F` | usd_per_oz | g |
| `us/metals/copper` | yahoo | `HG=F` | cents_per_lb | kg |
| `us/macro/ppi_all_commodities` | fred | `PPIACO` | index | index |

## Cron tiers (`PollerService` in `@tradeinflation/oracle`)

| Tier | Cadence | Frequencies picked up |
|---|---|---|
| intraday | every 5 minutes | `tick`, `1s`, `10s`, `30s`, `1m`, `5m`, `15m`, `30m`, `1h` |
| daily | `30 23 * * *` UTC | `1d`, `1w` |
| monthly | `0 3 1 * *` UTC (1st @ 03:00) | `1mo`, `1q`, `1y` |

Each tier narrowly executes only specs whose `source.frequency` matches.

## Example flow

```bash
# Standalone one-shot (no server needed):
npm run ingest

# Or via running server:
npm run dev                           # in one terminal
npm run seed                          # in another
curl -X POST http://localhost:3000/oracle/execute \
  -H "Content-Type: application/json" \
  -d '{"regionId":"us","includeDescendants":true,"targetCurrency":"USD"}'

curl -X POST http://localhost:3000/recommendations \
  -H "Content-Type: application/json" \
  -d '{"regionId":"us","categoryId":"grains","targetCurrency":"USD"}'
```
