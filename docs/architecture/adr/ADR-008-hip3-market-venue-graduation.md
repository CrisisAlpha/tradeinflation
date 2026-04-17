# ADR-008: hip3-market vehicle-to-venue graduation criteria

## Status
Accepted

## Context
`@tradeinflation/hip3-market` ships in two logical modes:
- **Vehicle mode (v1, default).** The package exists solely to settle tradeinflation's own hedge legs on Hyperliquid HIP-3. No external market makers, no dedicated insurance fund, no liquidation bot, no MM incentive program. Noop/local adapters are bound to every port.
- **Venue mode (v2+).** The package operates a standalone commodity builder-perp venue that serves consumers beyond tradeinflation. Requires operational commitments that are explicitly out of scope for v1.

The package's port design already includes dormant fields (`mmIncentiveConfig`, `insuranceFundPointer`, `liquidationHookUrl` on `MARKET_REGISTRY_PORT`) so that graduation is additive rather than a rewrite.

## Decision
hip3-market must remain in vehicle mode until **every** criterion below is independently true and documented:

1. **Flow.** Sustained 30-day average daily notional volume on the relevant commodity perp(s) exceeds a threshold (to be tuned - this ADR intentionally does not pin a number before we have real telemetry) that justifies operational investment.
2. **MM coverage.** At least two independent market-making parties have signed commitments for maker-side presence on the markets in question, with documented rebate or incentive terms.
3. **Oracle uptime.** The `ORACLE_SUBMITTER_PORT` implementation (currently the Python-sidecar adapter) has hit a documented uptime SLA over a 30-day window, with auditable logs of every submission and every retry.
4. **Insurance backstop.** A funded insurance pool exists, with an on-chain address and a published drawdown-and-top-up policy.
5. **Liquidation readiness.** A liquidation bot (or equivalent mechanism) is live on testnet with published parameters and has processed at least one synthetic stressed-close scenario.
6. **Incident runbook.** Operational runbooks exist for oracle failure, WS disconnect avalanche, builder-fee-approval revocation, and parameter-tuning roll-backs.

If any of the above is false, the package must not boot any venue-mode adapter. The module's composition layer (`Hip3MarketModule`) rejects venue-mode bindings at startup unless an explicit `HIP3_VENUE_MODE=1` flag is set *and* the above conditions are asserted through configuration.

## Consequences
- v1 contains named-but-empty extension points (`mmIncentiveConfig`, `insuranceFundPointer`, `liquidationHookUrl`, `MarketParameter` safe defaults). These are not dead code; they are the graduation contract.
- Authors of new features inside hip3-market are expected to ask "which mode does this belong to?" and to route venue-only work through a venue-mode adapter. Mixing venue concerns into vehicle adapters is a review rejection criterion.
- The criteria above are explicitly *subjective* on purpose - they exist to keep a solo-builder timeline honest about the difference between "we can submit oracle updates" and "we are ready to operate a venue." Pinning numeric thresholds now is premature optimization.
- Graduation, when it happens, will be its own ADR (ADR-009 or later) citing this one and the telemetry that justified the switch.
