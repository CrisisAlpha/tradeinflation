import assert from "node:assert/strict";
import test from "node:test";
import { BasketsService } from "../src/baskets/baskets.service";
import { InMemoryBasketRegistryRepository } from "../src/infrastructure/registry/in-memory-basket-registry.repository";

function buildService(): BasketsService {
  return new BasketsService(new InMemoryBasketRegistryRepository());
}

test("BasketsService resolves goods from region/category/good hierarchy", async () => {
  const service = buildService();

  await service.upsertTree({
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

  const goods = await service.resolveGoods(
    { regionId: "china", categoryId: "livestock" },
    true,
  );

  assert.equal(goods.length, 1);
  assert.equal(goods[0]?.path.goodId, "pork");
  assert.equal(goods[0]?.commodityKey, "CN_LIVESTOCK_PORK");
});
