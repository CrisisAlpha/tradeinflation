import { Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
import { BasketTree, ResolvedGood } from "../domain/types";
import { AddCategoryDto } from "./dto/add-category.dto";
import { AddGoodDto } from "./dto/add-good.dto";
import { AddRegionDto } from "./dto/add-region.dto";
import { UpsertBasketTreeDto } from "./dto/upsert-basket-tree.dto";
import { BasketsService } from "./baskets.service";

@Controller("baskets")
export class BasketsController {
  constructor(private readonly basketsService: BasketsService) {}

  @Post("tree")
  async upsertTree(@Body() input: UpsertBasketTreeDto): Promise<BasketTree> {
    return this.basketsService.upsertTree(input);
  }

  @Get("tree")
  async getTree(): Promise<BasketTree> {
    return this.basketsService.getTree();
  }

  @Get("goods")
  async resolveGoods(
    @Query("regionId") regionId: string,
    @Query("categoryId") categoryId?: string,
    @Query("goodId") goodId?: string,
    @Query("includeDescendants") includeDescendants = "true",
  ): Promise<ResolvedGood[]> {
    return this.basketsService.resolveGoods(
      { regionId, categoryId, goodId },
      includeDescendants === "true",
    );
  }

  @Post("regions")
  async addRegion(@Body() input: AddRegionDto): Promise<{ ok: true }> {
    await this.basketsService.addRegion(input);
    return { ok: true };
  }

  @Post("regions/:regionId/categories")
  async addCategory(
    @Param("regionId") regionId: string,
    @Body() input: AddCategoryDto,
  ): Promise<{ ok: true }> {
    await this.basketsService.addCategory(regionId, input);
    return { ok: true };
  }

  @Post("regions/:regionId/categories/:categoryId/goods")
  async addGood(
    @Param("regionId") regionId: string,
    @Param("categoryId") categoryId: string,
    @Body() input: AddGoodDto,
  ): Promise<{ ok: true }> {
    await this.basketsService.addGood(regionId, categoryId, input);
    return { ok: true };
  }

  @Delete("nodes")
  async removeNode(
    @Query("regionId") regionId: string,
    @Query("categoryId") categoryId?: string,
    @Query("goodId") goodId?: string,
  ): Promise<{ ok: true }> {
    await this.basketsService.removeNode({ regionId, categoryId, goodId });
    return { ok: true };
  }
}
