# ADR-004: Stack Selection

## Status
Accepted (current)

## Context
Solo-builder, quality-first timeline, recommendation-first MVP.

## Decision
- Primary control plane: TypeScript + NestJS.
- Frontend: Next.js web-first.
- Python inference worker remains optional extension if model complexity requires.

## Consequences
- Strong type-safe domain and faster single-runtime operations.
- Potential future multi-runtime expansion for ML-heavy paths.

