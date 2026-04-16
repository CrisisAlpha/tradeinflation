# tradeinflation Domain Model

## Entities

- `UserProfile`: preferences, region, risk posture.
- `HouseholdPlan`: recurring purchase profile and frequency.
- `ProductHedgeIntent`: one recommendation request from a user image/input.
- `CommodityLeg`: eligible tradable commodity reference.
- `OutcomeMarket`: HIP-4 target market metadata and settlement rule.
- `HedgeBasket`: weighted set of legs with target notional.
- `SettlementRecord`: outcome and attribution for post-resolution analysis.
- `YieldPosition`: treasury-RWA allocation state.

## Value Objects

- `ConfidenceScore` (0..1)
- `BasisRisk` (qualitative + score)
- `OracleRule` (source, timestamp, roll policy)
- `ContractRef` (exchange + symbol + tenor)
- `Money` (amount + currency)
- `RegionCode` (ISO-style normalization)
- `TimeWindow` (effective interval)

## Aggregates

### `HedgeBasketAggregate`
- Root: `HedgeBasket`
- Invariants:
  - All legs must be v1-eligible.
  - Weights sum to 1.0 (+/- tolerance).
  - Explainability payload must exist for each leg.

### `OrderExecutionAggregate` (future execution phase)
- Root: `OrderIntent`
- Invariants:
  - Builder fee authorization exists when required.
  - Idempotent client order identity.

### `SettlementAggregate`
- Root: `SettlementRecord`
- Invariants:
  - Oracle source and timestamp are immutable after finalization.
  - Outcome attribution is reproducible from stored inputs.

