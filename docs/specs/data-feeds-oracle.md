# data-feeds-oracle

## Objective
Specify settlement-quality feed references for each leg.

## v1 Policy
- Named listed instrument per leg.
- Fixed timestamp source and timezone.
- Explicit roll policy and holiday fallback.
- Immutable audit record of feed value used.

## Rejection Criteria
- No active listed derivative
- Ambiguous source ownership
- Inconsistent historical publication cadence

