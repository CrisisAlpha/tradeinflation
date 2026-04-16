# tradeinflation HIP-4 Finalized Plan

## Core Thesis

tradeinflation helps individuals and households hedge inflation risk in everyday purchases by mapping shelf products to upstream commodity exposures and presenting clear hedge recommendations.

The market includes three actor types:
- Hedgers (primary users)
- Speculators (liquidity and price discovery)
- Arbitrageurs/market makers (price efficiency)

## Product Definition

- Photo-first intake: users upload product images.
- Decomposition: vision + LLM + rules map product to a bill-of-materials style commodity mix.
- Recommendation mode (MVP): return curated hedge basket recommendations with explainability and confidence, not one-click execution in v1.
- Listed-leg constraint: v1 legs must map to active listed futures/options instruments for defensible settlement and tighter spreads.

## Hyperliquid / HIP-4 Alignment

- HIP-4 outcome contracts are the on-chain tradable layer for component-level events.
- Settlement rules must be explicit per leg (instrument, exchange, time, currency, roll rules).
- Builder integration must account for documented API constraints:
  - `approveBuilderFee` signed by main wallet
  - Builder fee fields per order (`builder.b`, `builder.f`)
  - Builder fee caps and approval querying
  - WebSocket reconnect + snapshot reconciliation requirements

## Architecture and OOP Principles

- Hexagonal architecture (ports/adapters) to isolate domain from vendors/APIs.
- SOLID module boundaries and explicit bounded contexts:
  - CatalogDecompositionContext
  - HedgeConstructionContext
  - MarketExecutionContext
  - OracleSettlementContext
  - WalletYieldContext
  - RiskComplianceContext
- Domain model with entities/value objects/aggregates for recommendation traceability and correctness.
- Event-driven integration for decomposition results, recommendation lifecycle, and market-state updates.

## Stack Direction (Current)

- Benchmark-informed default: TypeScript-first control plane.
- For solo builder + quality-first timeline:
  - Prefer TypeScript/NestJS as primary backend architecture.
  - Keep Python inference services as optional later extension if model complexity requires.
- Frontend starts web-first with camera capture support.

## RWA and Wallet Abstraction

- Treasury-linked RWA yield layer sits on the same chain as wallet abstraction.
- UX must clearly separate hedge exposure from yield exposure.

## Risk and Quality Requirements

- Recommendation explainability is mandatory (weights, confidence, basis risk, oracle-leg mapping).
- Hallucination control: rule checks + human curation on low-confidence paths.
- Immutable audit trace from input image to final recommendation output.
- Reliability targets include deterministic retries, idempotent handlers, and strict observability.

## Finalized Phase Checklist and KPIs

### Phase 0 - Architecture Freeze
- Deliverables: C4 diagrams, domain model, ADR approvals.
- Exit: no unresolved interface/data-flow ambiguities.

### Phase 1 - Recommendation Engine MVP
- Deliverables: image intake, decomposition, eligible-leg mapping, recommendation payload.
- KPIs:
  - recommendation_p95_latency <= 4s (excluding manual curation)
  - high_confidence_recommendation_rate >= 70%
  - explainability_completeness = 100%

### Phase 2 - Market Read + Simulation
- Deliverables: REST/WS ingestion, hedge simulator, deterministic audit trail.
- KPIs:
  - quote_freshness_p95 <= 1000ms
  - ws_recovery_time_p95 <= 5s
  - simulation_reproducibility = 100%

### Phase 3 - Liquidity Readiness
- Deliverables: arb mappings, MM metadata endpoint, spread/depth monitoring.
- KPI direction: tighter spreads and adequate depth for household-sized orders.

### Phase 4 - RWA + Wallet Routing
- Deliverables: same-chain RWA architecture, user-visible separation of hedge vs yield.
- KPIs:
  - allocation_flow_failure_rate < 1% (staging)
  - reconciliation_accuracy = 100%

### Phase 5 - Mainnet Go/No-Go
- Deliverables: incident runbooks, signing/security checklist, builder-fee launch readiness.
- Exit: incident drills pass and no critical unresolved correctness/integrity risks.

## Source of Prior Iterations

Canonical iterative planning source:
- `C:\Users\taiti\.cursor\plans\tradeinflation_hip-4_plan_95cc0c8d.plan.md`
