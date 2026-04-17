import { Module } from "@nestjs/common";
import { ORACLE_SUBMITTER_PORT } from "./ports/oracle-submitter.port";
import { BUILDER_FEE_PORT } from "./ports/builder-fee.port";
import { HYPERLIQUID_WS_PORT } from "./ports/hyperliquid-ws.port";
import { MARKET_REGISTRY_PORT } from "./ports/market-registry.port";
import { KEY_MANAGEMENT_PORT } from "./ports/key-management.port";
import { NoopSubmitterAdapter } from "./adapters/noop-submitter.adapter";
import { NoopBuilderFeeAdapter } from "./adapters/noop-builder-fee.adapter";
import { NoopHyperliquidWsAdapter } from "./adapters/noop-hyperliquid-ws.adapter";
import { LocalKeyManagementAdapter } from "./adapters/local-key-management.adapter";
import { InMemoryMarketRegistry } from "./adapters/in-memory-market-registry.adapter";

// Default in v1 (vehicle mode): every port is bound to its Noop/local adapter.
// Upgrades happen by passing a forRoot({...}) override that swaps any port to
// a production adapter, e.g. { submitter: PythonSidecarSubmitterAdapter }.
// ADR-008 captures the rules for when each swap is allowed.
@Module({
  providers: [
    NoopSubmitterAdapter,
    NoopBuilderFeeAdapter,
    NoopHyperliquidWsAdapter,
    LocalKeyManagementAdapter,
    InMemoryMarketRegistry,
    { provide: ORACLE_SUBMITTER_PORT, useExisting: NoopSubmitterAdapter },
    { provide: BUILDER_FEE_PORT, useExisting: NoopBuilderFeeAdapter },
    { provide: HYPERLIQUID_WS_PORT, useExisting: NoopHyperliquidWsAdapter },
    { provide: MARKET_REGISTRY_PORT, useExisting: InMemoryMarketRegistry },
    { provide: KEY_MANAGEMENT_PORT, useExisting: LocalKeyManagementAdapter },
  ],
  exports: [
    ORACLE_SUBMITTER_PORT,
    BUILDER_FEE_PORT,
    HYPERLIQUID_WS_PORT,
    MARKET_REGISTRY_PORT,
    KEY_MANAGEMENT_PORT,
  ],
})
export class Hip3MarketModule {}
