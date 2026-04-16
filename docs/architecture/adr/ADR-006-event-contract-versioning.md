# ADR-006: Event Contract Versioning

## Status
Accepted

## Context
Recommendation and market data contracts evolve; breaking changes must not corrupt auditability.

## Decision
- Version all inter-service event schemas.
- Use additive changes for minor versions.
- Require migration notes and replay tests for major-version changes.

## Consequences
- Safer evolution and reproducible historical analysis.
- Extra governance overhead for schema changes.

