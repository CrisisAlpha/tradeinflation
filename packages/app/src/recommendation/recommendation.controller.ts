import { Body, Controller, Post } from "@nestjs/common";
import { IsBoolean, IsOptional, IsString } from "class-validator";
import type { HedgeRecommendation } from "./recommendation.types";
import { RecommendationService } from "./recommendation.service";

class BuildRecommendationDto {
  @IsString()
  regionId!: string;

  @IsString()
  @IsOptional()
  categoryId?: string;

  @IsString()
  @IsOptional()
  goodId?: string;

  @IsString()
  targetCurrency!: string;

  @IsBoolean()
  @IsOptional()
  includeDescendants?: boolean;
}

@Controller("recommendations")
export class RecommendationController {
  constructor(private readonly recommendationService: RecommendationService) {}

  @Post()
  async build(
    @Body() input: BuildRecommendationDto,
  ): Promise<HedgeRecommendation> {
    return this.recommendationService.build({
      regionId: input.regionId,
      categoryId: input.categoryId,
      goodId: input.goodId,
      targetCurrency: input.targetCurrency,
    });
  }
}
