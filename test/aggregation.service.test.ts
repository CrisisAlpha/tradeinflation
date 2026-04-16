import assert from "node:assert/strict";
import test from "node:test";
import { AggregationService } from "../src/oracle/pipeline/aggregation.service";
import { InMemoryPriceStoreRepository } from "../src/infrastructure/store/in-memory-price-store.repository";
import { InMemoryWeightRegistryRepository } from "../src/infrastructure/registry/in-memory-weight-registry.repository";
import { OracleAggregationStage, PriceObservation } from "../src/domain/types";

function makeObservation(
  regionId: string,
  categoryId: string,
  goodId: string,
  value: number,
): PriceObservation {
  return {
    observationId: `${regionId}-${categoryId}-${goodId}`,
    path: { regionId, categoryId, goodId },
    commodityKey: `${regionId}_${categoryId}_${goodId}`,
    rawValue: value,
    rawUnit: "kg",
    rawCurrency: "USD",
    normalizedValue: value,
    normalizedUnit: "kg",
    normalizedCurrency: "USD",
    source: {
      providerId: "test", sourceType: "exchange", venue: "test",
      symbol: "X", field: "settlement", frequency: "1d", currency: "USD", timezone: "UTC",
    },
    observedAt: "2026-04-01T00:00:00Z",
    ingestedAt: "2026-04-01T00:00:01Z",
  };
}

test("equal_weight aggregation computes mean across goods in a category", async () => {
  const store = new InMemoryPriceStoreRepository();
  const weights = new InMemoryWeightRegistryRepository();
  const service = new AggregationService(store, weights);

  await store.append(makeObservation("china", "livestock", "pork", 30));
  await store.append(makeObservation("china", "livestock", "chicken", 20));

  const stages: OracleAggregationStage[] = [
    {
      level: "category",
      outputKey: "china/livestock",
      inputKeys: ["china/livestock/pork", "china/livestock/chicken"],
    },
    {
      level: "region",
      outputKey: "china",
      inputKeys: ["china/livestock"],
    },
  ];

  const results = await service.aggregate(stages, "equal_weight", "USD");

  const catResult = results.find((r) => r.level === "category");
  assert.ok(catResult);
  assert.equal(catResult.value, 25);
  assert.equal(catResult.inputCount, 2);

  const regionResult = results.find((r) => r.level === "region");
  assert.ok(regionResult);
  assert.equal(regionResult.value, 25);
});

test("custom_weight aggregation uses registered weights", async () => {
  const store = new InMemoryPriceStoreRepository();
  const weightRegistry = new InMemoryWeightRegistryRepository();
  const service = new AggregationService(store, weightRegistry);

  await store.append(makeObservation("china", "livestock", "pork", 30));
  await store.append(makeObservation("china", "livestock", "chicken", 10));

  await weightRegistry.setWeights("china/livestock", [
    { path: { regionId: "china", categoryId: "livestock", goodId: "pork" }, weight: 3 },
    { path: { regionId: "china", categoryId: "livestock", goodId: "chicken" }, weight: 1 },
  ]);

  const stages: OracleAggregationStage[] = [
    {
      level: "category",
      outputKey: "china/livestock",
      inputKeys: ["china/livestock/pork", "china/livestock/chicken"],
    },
  ];

  const results = await service.aggregate(stages, "custom_weight", "USD");

  const catResult = results.find((r) => r.level === "category");
  assert.ok(catResult);
  assert.equal(catResult.value, 25);
});

test("currency mismatch throws an error", async () => {
  const store = new InMemoryPriceStoreRepository();
  const weights = new InMemoryWeightRegistryRepository();
  const service = new AggregationService(store, weights);

  const obs = makeObservation("china", "livestock", "pork", 30);
  obs.normalizedCurrency = "CNY";
  await store.append(obs);

  const stages: OracleAggregationStage[] = [
    {
      level: "category",
      outputKey: "china/livestock",
      inputKeys: ["china/livestock/pork"],
    },
  ];

  await assert.rejects(
    () => service.aggregate(stages, "equal_weight", "USD"),
    /Currency mismatch/,
  );
});
