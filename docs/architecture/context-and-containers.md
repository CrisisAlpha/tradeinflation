# tradeinflation Context and Containers

## System Context

tradeinflation is a hedger-first application that helps households map shelf products to upstream commodity risk and generate explainable hedge recommendations linked to HIP-4-compatible market legs.

External systems:
- Hyperliquid (`info`, `exchange`, WebSocket)
- Listed market data providers (futures/options references)
- Vision provider
- LLM provider
- Treasury-RWA provider

## Container View

1. `web-app` (Next.js)
- Product photo capture and recommendation UX
- Wallet abstraction UX and portfolio visibility

2. `api-control-plane` (NestJS)
- Public API
- Domain orchestration
- Recommendation assembly
- Audit log writes

3. `inference-worker` (optional Python service)
- Image enrichment
- Decomposition/ranking models

4. `market-data-ingestor`
- Hyperliquid WS/REST subscriptions
- Snapshot reconciliation
- Normalized market cache

5. `postgres`
- Core domain state
- Recommendation and audit records

6. `redis`
- Short-lived cache
- Queue backpressure and retries

## Bounded Context Mapping

- CatalogDecompositionContext
- HedgeConstructionContext
- MarketExecutionContext
- OracleSettlementContext
- WalletYieldContext
- RiskComplianceContext

## Key Interfaces

- `VisionPort`
- `LlmPort`
- `MarketDataPort`
- `HyperliquidInfoPort`
- `HyperliquidExchangePort`
- `OracleFeedPort`
- `RwaCustodyPort`

