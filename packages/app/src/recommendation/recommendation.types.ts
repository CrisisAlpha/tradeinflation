import type { BasketPath } from "@tradeinflation/oracle/domain";

// Placeholder surface for the retail hedge recommendation output. v1 returns a
// single HedgeLeg per resolved good as a pass-through from oracle; later phases
// add basket-to-leg mapping, weighting, confidence, and explainability.
export interface HedgeLeg {
  commodityKey: string;
  path: Required<BasketPath>;
  marketId: string | null;
  legId: string | null;
  referencePrice: number;
  referenceCurrency: string;
  confidence: number;
  rationale: string;
}

export interface HedgeRecommendation {
  recommendationId: string;
  generatedAt: string;
  scope: BasketPath;
  legs: HedgeLeg[];
  explainability: {
    sourceSpecs: string[];
    notes: string[];
  };
}

export interface BuildRecommendationInput {
  regionId: string;
  categoryId?: string;
  goodId?: string;
  targetCurrency: string;
}
