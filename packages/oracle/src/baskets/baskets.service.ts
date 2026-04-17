import { Inject, Injectable } from "@nestjs/common";
import { BASKET_REGISTRY_PORT, BasketRegistryPort } from "../domain/ports/basket-registry.port";
import {
  BasketPath,
  BasketTree,
  CategoryNode,
  GoodNode,
  RegionNode,
  ResolvedGood,
} from "../domain/types";
import { UpsertBasketTreeDto } from "./dto/upsert-basket-tree.dto";

@Injectable()
export class BasketsService {
  constructor(
    @Inject(BASKET_REGISTRY_PORT)
    private readonly basketRegistry: BasketRegistryPort,
  ) {}

  async upsertTree(input: UpsertBasketTreeDto): Promise<BasketTree> {
    const tree: BasketTree = {
      version: input.version,
      regions: input.regions,
    };

    await this.basketRegistry.save(tree);
    return tree;
  }

  async getTree(): Promise<BasketTree> {
    return this.basketRegistry.getTree();
  }

  async resolveGoods(path: BasketPath, includeDescendants: boolean): Promise<ResolvedGood[]> {
    return this.basketRegistry.resolveGoods(path, includeDescendants);
  }

  async addRegion(region: RegionNode): Promise<void> {
    await this.basketRegistry.addRegion(region);
  }

  async addCategory(regionId: string, category: CategoryNode): Promise<void> {
    await this.basketRegistry.addCategory(regionId, category);
  }

  async addGood(regionId: string, categoryId: string, good: GoodNode): Promise<void> {
    await this.basketRegistry.addGood(regionId, categoryId, good);
  }

  async removeNode(path: BasketPath): Promise<void> {
    await this.basketRegistry.removeNode(path);
  }
}
