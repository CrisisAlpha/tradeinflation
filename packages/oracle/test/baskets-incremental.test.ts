import assert from "node:assert/strict";
import test from "node:test";
import { BasketsService } from "../src/baskets/baskets.service";
import { InMemoryBasketRegistryRepository } from "../src/infrastructure/registry/in-memory-basket-registry.repository";

function buildService(): BasketsService {
  return new BasketsService(new InMemoryBasketRegistryRepository());
}

test("addRegion adds a new region to an empty tree", async () => {
  const service = buildService();

  await service.addRegion({
    level: "region",
    id: "china",
    label: "China",
    categories: [],
  });

  const tree = await service.getTree();
  assert.equal(tree.regions.length, 1);
  assert.equal(tree.regions[0]?.id, "china");
});

test("addCategory adds a category under an existing region", async () => {
  const service = buildService();

  await service.addRegion({ level: "region", id: "china", label: "China", categories: [] });
  await service.addCategory("china", { level: "category", id: "livestock", label: "Livestock", goods: [] });

  const tree = await service.getTree();
  assert.equal(tree.regions[0]?.categories.length, 1);
  assert.equal(tree.regions[0]?.categories[0]?.id, "livestock");
});

test("addGood adds a good under an existing category", async () => {
  const service = buildService();

  await service.addRegion({ level: "region", id: "china", label: "China", categories: [] });
  await service.addCategory("china", { level: "category", id: "livestock", label: "Livestock", goods: [] });
  await service.addGood("china", "livestock", {
    level: "good", id: "pork", label: "Pork", commodityKey: "CN_LIVESTOCK_PORK", unit: "kg",
  });

  const goods = await service.resolveGoods({ regionId: "china", categoryId: "livestock" }, true);
  assert.equal(goods.length, 1);
  assert.equal(goods[0]?.path.goodId, "pork");
});

test("removeNode removes a good without affecting siblings", async () => {
  const service = buildService();

  await service.addRegion({ level: "region", id: "china", label: "China", categories: [] });
  await service.addCategory("china", { level: "category", id: "livestock", label: "Livestock", goods: [] });
  await service.addGood("china", "livestock", {
    level: "good", id: "pork", label: "Pork", commodityKey: "CN_LIVESTOCK_PORK", unit: "kg",
  });
  await service.addGood("china", "livestock", {
    level: "good", id: "chicken", label: "Chicken", commodityKey: "CN_LIVESTOCK_CHICKEN", unit: "kg",
  });

  await service.removeNode({ regionId: "china", categoryId: "livestock", goodId: "pork" });

  const goods = await service.resolveGoods({ regionId: "china", categoryId: "livestock" }, true);
  assert.equal(goods.length, 1);
  assert.equal(goods[0]?.path.goodId, "chicken");
});

test("removeNode removes an entire region", async () => {
  const service = buildService();

  await service.addRegion({ level: "region", id: "china", label: "China", categories: [] });
  await service.addRegion({ level: "region", id: "us", label: "United States", categories: [] });

  await service.removeNode({ regionId: "china" });

  const tree = await service.getTree();
  assert.equal(tree.regions.length, 1);
  assert.equal(tree.regions[0]?.id, "us");
});
