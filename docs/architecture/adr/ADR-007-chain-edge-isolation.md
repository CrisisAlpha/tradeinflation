# ADR-007: Chain-edge isolation

## Status
Accepted

## Context
The monorepo now has three packages: `@tradeinflation/oracle` (commodity substrate), `@tradeinflation/hip3-market` (Hyperliquid HIP-3 adapter), and `@tradeinflation/app` (retail product). The oracle substrate must remain reusable and replaceable - its value evaporates the moment it takes a direct dependency on any particular chain or submission venue.

## Decision
- `packages/oracle/src/**` must not import any Hyperliquid- or EVM-specific library. Concretely: no `viem`, `ethers`, `@nktkas/hyperliquid`, or any `@hyperliquid-*` package.
- All signing bytes, EIP-712 domain separators, builder-fee flows, and Hyperliquid-specific WebSocket semantics live in `packages/hip3-market/src/**`.
- The boundary is enforced mechanically by `scripts/check-chain-guard.mjs`, which runs as part of `npm run check`. A violation fails CI with a pointer to this ADR.
- Cross-package imports are allowed only in one direction: `hip3-market -> oracle` and `app -> oracle + hip3-market`. The oracle package never imports from the other two.
- If a feature looks like it needs a chain-specific primitive inside oracle (for example, "attach a chain transaction hash to a price observation"), the correct move is to add a domain-level field or port inside oracle and let hip3-market supply the chain-specific value through it.

## Consequences
- Oracle remains a candidate for extraction into a standalone repo or publish target without code surgery.
- Concrete Hyperliquid correctness risks (signing, nonce handling, WS reconnect) concentrate in one reviewable package.
- Adding a second execution venue (for example a different L1 or a CEX bridge) is a new sibling package next to `hip3-market`, not a fork of oracle.
- The guard script has to stay zero-dep and simple so it is never skipped or disabled. No eslint plugin churn in its critical path.
