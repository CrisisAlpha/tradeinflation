import assert from "node:assert/strict";
import test from "node:test";
import { InMemoryBasketRegistryRepository } from "../src/infrastructure/registry/in-memory-basket-registry.repository";
import { InMemoryOracleSpecRegistryRepository } from "../src/infrastructure/registry/in-memory-oracle-spec-registry.repository";
import { InMemoryWeightRegistryRepository } from "../src/infrastructure/registry/in-memory-weight-registry.repository";
import { OracleService } from "../src/oracle/oracle.service";
import { OracleExecutorService } from "../src/oracle/oracle-executor.service";

async function buildService(): Promise<OracleService> {
  const baskets = new InMemoryBasketRegistryRepository();
  const specs = new InMemoryOracleSpecRegistryRepository();

  await baskets.save({
    version: "v1",
    regions: [
      {
        level: "region",
        id: "china",
        label: "China",
        categories: [
          {
            level: "category",
            id: "livestock",
            label: "Livestock",
            goods: [
              {
                level: "good",
                id: "pork",
                label: "Pork",
                commodityKey: "CN_LIVESTOCK_PORK",
                unit: "kg",
              },
            ],
          },
        ],
      },
    ],
  });

  await specs.upsert({
    specId: "cn-pork-main",
    path: {
      regionId: "china",
      categoryId: "livestock",
      goodId: "pork",
    },
    commodityKey: "CN_LIVESTOCK_PORK",
    source: {
      providerId: "primary-feed",
      sourceType: "exchange",
      venue: "dce",
      symbol: "PORK_CONT",
      field: "settlement",
      frequency: "1d",
      currency: "CNY",
      timezone: "Asia/Shanghai",
    },
    normalization: {
      outputUnit: "kg",
      transforms: ["identity"],
    },
    aggregationMethod: "official_settlement",
  });

  const weights = new InMemoryWeightRegistryRepository();
  const executor = {
    execute: async () => ({
      planId: "",
      fetchedCount: 0,
      failedCount: 0,
      errors: [],
      aggregatedPrices: [],
    }),
  } as unknown as OracleExecutorService;

  return new OracleService(baskets, specs, weights, executor);
}

test("OracleService builds grouped orchestration plan from basket scope", async () => {
  const service = await buildService();

  const plan = await service.buildPlan({
    regionId: "china",
    categoryId: "livestock",
    includeDescendants: true,
  });

  assert.equal(plan.resolvedGoods, 1);
  assert.equal(plan.missingSpecs.length, 0);
  assert.equal(plan.providerBatches.length, 1);
  assert.equal(plan.providerBatches[0]?.requests.length, 1);
  assert.ok(plan.aggregationStages.some((stage) => stage.level === "category"));
  assert.ok(plan.aggregationStages.some((stage) => stage.level === "region"));
});
