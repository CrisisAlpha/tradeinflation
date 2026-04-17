import { Injectable, NotFoundException } from "@nestjs/common";
import { BasketRegistryPort } from "../../domain/ports/basket-registry.port";
import {
  BasketPath,
  BasketTree,
  CategoryNode,
  GoodNode,
  RegionNode,
  ResolvedGood,
} from "../../domain/types";

@Injectable()
export class InMemoryBasketRegistryRepository implements BasketRegistryPort {
  private tree: BasketTree = {
    version: "empty",
    regions: [],
  };

  async save(tree: BasketTree): Promise<void> {
    this.tree = tree;
  }

  async getTree(): Promise<BasketTree> {
    return this.tree;
  }

  async resolveGoods(path: BasketPath, includeDescendants: boolean): Promise<ResolvedGood[]> {
    const region = this.findRegion(path.regionId);
    if (!region) {
      throw new NotFoundException(`Region ${path.regionId} not found.`);
    }

    if (path.goodId && path.categoryId) {
      const category = this.findCategory(region, path.categoryId);
      const good = category?.goods.find((item) => item.id === path.goodId);
      if (!category || !good) {
        throw new NotFoundException(
          `Good ${path.goodId} not found under ${path.regionId}/${path.categoryId}.`,
        );
      }

      return [
        {
          path: {
            regionId: region.id,
            categoryId: category.id,
            goodId: good.id,
          },
          commodityKey: good.commodityKey,
          label: good.label,
          unit: good.unit,
        },
      ];
    }

    if (path.categoryId) {
      const category = this.findCategory(region, path.categoryId);
      if (!category) {
        throw new NotFoundException(
          `Category ${path.categoryId} not found under region ${path.regionId}.`,
        );
      }
      if (!includeDescendants) {
        return [];
      }
      return this.mapCategoryGoods(region.id, category);
    }

    if (!includeDescendants) {
      return [];
    }

    return region.categories.flatMap((category) => this.mapCategoryGoods(region.id, category));
  }

  async addRegion(region: RegionNode): Promise<void> {
    const existing = this.findRegion(region.id);
    if (existing) {
      throw new Error(`Region ${region.id} already exists.`);
    }
    this.tree.regions.push(region);
  }

  async addCategory(regionId: string, category: CategoryNode): Promise<void> {
    const region = this.findRegion(regionId);
    if (!region) {
      throw new NotFoundException(`Region ${regionId} not found.`);
    }
    const existing = this.findCategory(region, category.id);
    if (existing) {
      throw new Error(`Category ${category.id} already exists under region ${regionId}.`);
    }
    region.categories.push(category);
  }

  async addGood(regionId: string, categoryId: string, good: GoodNode): Promise<void> {
    const region = this.findRegion(regionId);
    if (!region) {
      throw new NotFoundException(`Region ${regionId} not found.`);
    }
    const category = this.findCategory(region, categoryId);
    if (!category) {
      throw new NotFoundException(`Category ${categoryId} not found under region ${regionId}.`);
    }
    const existing = category.goods.find((g) => g.id === good.id);
    if (existing) {
      throw new Error(
        `Good ${good.id} already exists under ${regionId}/${categoryId}.`,
      );
    }
    category.goods.push(good);
  }

  async removeNode(path: BasketPath): Promise<void> {
    if (path.goodId && path.categoryId) {
      const region = this.findRegion(path.regionId);
      if (!region) return;
      const category = this.findCategory(region, path.categoryId);
      if (!category) return;
      category.goods = category.goods.filter((g) => g.id !== path.goodId);
      return;
    }

    if (path.categoryId) {
      const region = this.findRegion(path.regionId);
      if (!region) return;
      region.categories = region.categories.filter((c) => c.id !== path.categoryId);
      return;
    }

    this.tree.regions = this.tree.regions.filter((r) => r.id !== path.regionId);
  }

  private findRegion(regionId: string): RegionNode | undefined {
    return this.tree.regions.find((region) => region.id === regionId);
  }

  private findCategory(region: RegionNode, categoryId: string): CategoryNode | undefined {
    return region.categories.find((category) => category.id === categoryId);
  }

  private mapCategoryGoods(regionId: string, category: CategoryNode): ResolvedGood[] {
    return category.goods.map((good) => ({
      path: {
        regionId,
        categoryId: category.id,
        goodId: good.id,
      },
      commodityKey: good.commodityKey,
      label: good.label,
      unit: good.unit,
    }));
  }
}
