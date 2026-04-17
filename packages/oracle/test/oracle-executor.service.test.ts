import assert from "node:assert/strict";
import test from "node:test";
import { OracleExecutorService } from "../src/oracle/oracle-executor.service";
import { NormalizationService } from "../src/oracle/pipeline/normalization.service";
import { AggregationService } from "../src/oracle/pipeline/aggregation.service";
import { InMemoryPriceStoreRepository } from "../src/infrastructure/store/in-memory-price-store.repository";
import { InMemoryWeightRegistryRepository } from "../src/infrastructure/registry/in-memory-weight-registry.repository";
import { StubCurrencyAdapter } from "../src/infrastructure/currency/stub-currency.adapter";
import { DataProviderPort } from "../src/domain/ports/data-provider.port";
import { OracleFetchInstruction, OracleOrchestrationPlan, RawPriceResult } from "../src/domain/types";

class MockDataProvider implements DataProviderPort {
  readonly calls: string[] = [];

  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    this.calls.push(instruction.requestKey);
    return {
      value: 42,
      unit: "kg",
      currency: "USD",
      timestamp: "2026-04-01T00:00:00Z",
      providerGroup: instruction.providerGroup,
    };
  }
}

function buildPlan(): OracleOrchestrationPlan {
  return {
    planId: "test-plan",
    generatedAt: "2026-04-01T00:00:00Z",
    scope: {
      path: { regionId: "china", categoryId: "livestock" },
      includeDescendants: true,
    },
    resolvedGoods: 1,
    missingSpecs: [],
    providerBatches: [
      {
        providerGroup: "primary-feed:dce",
        requests: [
          {
            providerGroup: "primary-feed:dce",
            requestKey: "PORK_CONT:settlement:china:livestock:pork",
            targetPath: { regionId: "china", categoryId: "livestock", goodId: "pork" },
            commodityKey: "CN_LIVESTOCK_PORK",
            source: {
              providerId: "primary-feed",
              sourceType: "exchange",
              venue: "dce",
              symbol: "PORK_CONT",
              field: "settlement",
              frequency: "1d",
              currency: "USD",
              timezone: "Asia/Shanghai",
            },
            normalization: { outputUnit: "kg", transforms: ["identity"] },
            aggregationMethod: "official_settlement",
          },
        ],
      },
    ],
    aggregationStages: [
      {
        level: "category",
        outputKey: "china/livestock",
        inputKeys: ["china/livestock/pork"],
      },
      {
        level: "region",
        outputKey: "china",
        inputKeys: ["china/livestock"],
      },
    ],
  };
}

test("OracleExecutorService fetches, normalizes, stores, and aggregates", async () => {
  const mockProvider = new MockDataProvider();
  const priceStore = new InMemoryPriceStoreRepository();
  const weightRegistry = new InMemoryWeightRegistryRepository();
  const normalization = new NormalizationService(new StubCurrencyAdapter());
  const aggregation = new AggregationService(priceStore, weightRegistry);

  const executor = new OracleExecutorService(
    mockProvider,
    priceStore,
    normalization,
    aggregation,
  );

  const plan = buildPlan();
  const result = await executor.execute(plan, "USD");

  assert.equal(result.planId, "test-plan");
  assert.equal(result.fetchedCount, 1);
  assert.equal(result.failedCount, 0);
  assert.equal(result.errors.length, 0);

  assert.equal(mockProvider.calls.length, 1);

  const stored = await priceStore.queryLatest({
    regionId: "china", categoryId: "livestock", goodId: "pork",
  });
  assert.ok(stored);
  assert.equal(stored.normalizedValue, 42);

  assert.ok(result.aggregatedPrices.some((p) => p.level === "category"));
  assert.ok(result.aggregatedPrices.some((p) => p.level === "region"));
});
