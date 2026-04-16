import { Module } from "@nestjs/common";
import { ORACLE_SPEC_REGISTRY_PORT } from "@/domain/ports/oracle-spec-registry.port";
import { DATA_PROVIDER_PORT } from "@/domain/ports/data-provider.port";
import { PRICE_STORE_PORT } from "@/domain/ports/price-store.port";
import { CURRENCY_PORT } from "@/domain/ports/currency.port";
import { WEIGHT_REGISTRY_PORT } from "@/domain/ports/weight-registry.port";
import { InMemoryOracleSpecRegistryRepository } from "@/infrastructure/registry/in-memory-oracle-spec-registry.repository";
import { InMemoryPriceStoreRepository } from "@/infrastructure/store/in-memory-price-store.repository";
import { InMemoryWeightRegistryRepository } from "@/infrastructure/registry/in-memory-weight-registry.repository";
import { HttpDataProviderAdapter } from "@/infrastructure/providers/http-data-provider.adapter";
import { StubCurrencyAdapter } from "@/infrastructure/currency/stub-currency.adapter";
import { BasketsModule } from "@/baskets/baskets.module";
import { OracleController } from "./oracle.controller";
import { OracleService } from "./oracle.service";
import { OracleExecutorService } from "./oracle-executor.service";
import { NormalizationService } from "./pipeline/normalization.service";
import { AggregationService } from "./pipeline/aggregation.service";

@Module({
  imports: [BasketsModule],
  controllers: [OracleController],
  providers: [
    OracleService,
    OracleExecutorService,
    NormalizationService,
    AggregationService,
    InMemoryOracleSpecRegistryRepository,
    InMemoryPriceStoreRepository,
    InMemoryWeightRegistryRepository,
    HttpDataProviderAdapter,
    StubCurrencyAdapter,
    {
      provide: ORACLE_SPEC_REGISTRY_PORT,
      useExisting: InMemoryOracleSpecRegistryRepository,
    },
    {
      provide: PRICE_STORE_PORT,
      useExisting: InMemoryPriceStoreRepository,
    },
    {
      provide: DATA_PROVIDER_PORT,
      useExisting: HttpDataProviderAdapter,
    },
    {
      provide: CURRENCY_PORT,
      useExisting: StubCurrencyAdapter,
    },
    {
      provide: WEIGHT_REGISTRY_PORT,
      useExisting: InMemoryWeightRegistryRepository,
    },
  ],
})
export class OracleModule {}
