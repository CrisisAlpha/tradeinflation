import {
  BasketPath,
  BasketTree,
  CategoryNode,
  GoodNode,
  RegionNode,
  ResolvedGood,
} from "../types";

export const BASKET_REGISTRY_PORT = "BASKET_REGISTRY_PORT";

export interface BasketRegistryPort {
  save(tree: BasketTree): Promise<void>;
  getTree(): Promise<BasketTree>;
  resolveGoods(path: BasketPath, includeDescendants: boolean): Promise<ResolvedGood[]>;
  addRegion(region: RegionNode): Promise<void>;
  addCategory(regionId: string, category: CategoryNode): Promise<void>;
  addGood(regionId: string, categoryId: string, good: GoodNode): Promise<void>;
  removeNode(path: BasketPath): Promise<void>;
}
