import assert from "node:assert/strict";
import test from "node:test";
import { InMemoryMarketRegistry } from "../src/adapters/in-memory-market-registry.adapter";

test("InMemoryMarketRegistry registers and recalls records by commodity key", async () => {
  const registry = new InMemoryMarketRegistry();

  await registry.register({
    marketId: "us-grains-corn",
    legId: "zc-continuous",
    commodityKey: "US_GRAINS_CORN",
    oracleSpecId: "us-grains-corn",
    parameters: {
      feeRateBps: 5,
      maxLeverage: 10,
      mmIncentiveConfig: null,
      insuranceFundPointer: null,
      liquidationHookUrl: null,
    },
    deployedAt: "2026-04-17T00:00:00Z",
  });

  const found = await registry.findByCommodity("US_GRAINS_CORN");
  assert.ok(found);
  assert.equal(found!.marketId, "us-grains-corn");
  assert.equal(found!.parameters.mmIncentiveConfig, null);

  const list = await registry.list();
  assert.equal(list.length, 1);
});

test("InMemoryMarketRegistry returns null for unknown commodity", async () => {
  const registry = new InMemoryMarketRegistry();
  assert.equal(await registry.findByCommodity("NOPE"), null);
});
