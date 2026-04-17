import { Inject, Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { OracleService } from "@tradeinflation/oracle/nest";
import {
  MARKET_REGISTRY_PORT,
  type MarketRegistryPort,
} from "@tradeinflation/hip3-market";
import type {
  BuildRecommendationInput,
  HedgeLeg,
  HedgeRecommendation,
} from "./recommendation.types";

// v1 scaffold: drives an oracle execution, pairs each aggregated price with a
// registered HIP-3 market (if any), and emits a trivially explainable hedge
// recommendation. Real basket-to-leg weighting, confidence scoring, and photo
// decomposition are later phases (see plan non-goals). The shape here is the
// contract downstream surfaces (HTTP API, UI) lock onto.
@Injectable()
export class RecommendationService {
  private readonly logger = new Logger(RecommendationService.name);

  constructor(
    private readonly oracleService: OracleService,
    @Inject(MARKET_REGISTRY_PORT)
    private readonly marketRegistry: MarketRegistryPort,
  ) {}

  async build(input: BuildRecommendationInput): Promise<HedgeRecommendation> {
    const execution = await this.oracleService.execute({
      regionId: input.regionId,
      categoryId: input.categoryId,
      goodId: input.goodId,
      includeDescendants: true,
      targetCurrency: input.targetCurrency,
    });

    const specs = await this.oracleService.listSpecs();
    const scopedSpecs = specs.filter(
      (s) =>
        s.path.regionId === input.regionId &&
        (!input.categoryId || s.path.categoryId === input.categoryId) &&
        (!input.goodId || s.path.goodId === input.goodId),
    );

    const legs: HedgeLeg[] = [];
    for (const spec of scopedSpecs) {
      const market = await this.marketRegistry.findByCommodity(spec.commodityKey);
      // In v1 we surface the category-level aggregation as the leg reference
      // because good-level fan-out is not yet plumbed through the pipeline.
      // A later phase replaces this with a per-good PriceStorePort lookup.
      const categoryKey = `${spec.path.regionId}/${spec.path.categoryId}`;
      const categoryAgg = execution.aggregatedPrices.find(
        (p) => p.level === "category" && p.outputKey === categoryKey,
      );

      legs.push({
        commodityKey: spec.commodityKey,
        path: spec.path,
        marketId: market?.marketId ?? null,
        legId: market?.legId ?? null,
        referencePrice: categoryAgg?.value ?? 0,
        referenceCurrency: categoryAgg?.currency ?? input.targetCurrency,
        confidence: market && categoryAgg ? 0.8 : categoryAgg ? 0.5 : 0.2,
        rationale: market
          ? `Oracle spec ${spec.specId} -> HIP-3 market ${market.marketId}`
          : `Oracle spec ${spec.specId} (no HIP-3 market registered yet; leg is advisory only)`,
      });
    }

    const recommendation: HedgeRecommendation = {
      recommendationId: randomUUID(),
      generatedAt: new Date().toISOString(),
      scope: {
        regionId: input.regionId,
        categoryId: input.categoryId,
        goodId: input.goodId,
      },
      legs,
      explainability: {
        sourceSpecs: scopedSpecs.map((s) => s.specId),
        notes: [
          `Fetched=${execution.fetchedCount} Failed=${execution.failedCount}`,
          legs.every((l) => l.marketId)
            ? "Every leg has a HIP-3 market mapping."
            : "Some legs are advisory (no HIP-3 market registered).",
        ],
      },
    };

    this.logger.log(
      `Built recommendation ${recommendation.recommendationId} with ${legs.length} leg(s).`,
    );
    return recommendation;
  }
}
