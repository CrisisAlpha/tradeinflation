# ADR-002: Builder Fee Policy

## Status
Accepted

## Context
Hyperliquid builder fee usage requires explicit user authorization and has protocol constraints.

## Decision
- Enforce builder-fee use only when user approval exists.
- Persist and periodically refresh approval state from `maxBuilderFee` / `approvedBuilders`.
- Keep builder fee values within documented caps and explicit product policy.

## Consequences
- Clear compliance and UX boundaries around fee attribution.
- Additional state sync requirements with Hyperliquid info endpoints.

