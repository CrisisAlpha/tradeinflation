# ADR-003: Oracle and Leg Eligibility (v1)

## Status
Accepted

## Context
Recommendation trust depends on verifiable settlement anchors and reproducible leg mapping.

## Decision
- v1 legs must map to actively listed futures/options underlyings.
- Oracle methodology is uniform by rule family (named instrument + source + timestamp + roll policy).
- Non-eligible legs are excluded from recommendation output.

## Consequences
- Higher trust and clearer market-maker participation.
- Reduced product coverage in early v1.

