export type BasketLevel = "region" | "category" | "good";
export type SourceType = "exchange" | "index" | "warehouse" | "manual";
export type AggregationMethod =
  | "last"
  | "vwap"
  | "official_settlement"
  | "equal_weight"
  | "custom_weight";

export interface BasketPath {
  regionId: string;
  categoryId?: string;
  goodId?: string;
}

export interface GoodNode {
  level: "good";
  id: string;
  label: string;
  commodityKey: string;
  unit: string;
}

export interface CategoryNode {
  level: "category";
  id: string;
  label: string;
  goods: GoodNode[];
}

export interface RegionNode {
  level: "region";
  id: string;
  label: string;
  categories: CategoryNode[];
}

export interface BasketTree {
  version: string;
  regions: RegionNode[];
}

export interface ResolvedGood {
  path: Required<BasketPath>;
  commodityKey: string;
  label: string;
  unit: string;
}

export interface OracleSourceRef {
  providerId: string;
  sourceType: SourceType;
  venue: string;
  symbol: string;
  field: string;
  frequency: string;
  currency: string;
  timezone: string;
}

export interface NormalizationRule {
  outputUnit: string;
  transforms: string[];
}

export interface OracleCommoditySpec {
  specId: string;
  path: Required<BasketPath>;
  commodityKey: string;
  source: OracleSourceRef;
  normalization: NormalizationRule;
  aggregationMethod: AggregationMethod;
}

export interface OracleRequestScope {
  path: BasketPath;
  includeDescendants: boolean;
  asOf?: string;
}

export interface OracleFetchInstruction {
  providerGroup: string;
  requestKey: string;
  targetPath: Required<BasketPath>;
  commodityKey: string;
  source: OracleSourceRef;
  normalization: NormalizationRule;
  aggregationMethod: AggregationMethod;
}

export interface OracleProviderBatch {
  providerGroup: string;
  requests: OracleFetchInstruction[];
}

export interface OracleAggregationStage {
  level: BasketLevel;
  outputKey: string;
  inputKeys: string[];
}

export interface OracleOrchestrationPlan {
  planId: string;
  generatedAt: string;
  scope: OracleRequestScope;
  resolvedGoods: number;
  missingSpecs: Required<BasketPath>[];
  providerBatches: OracleProviderBatch[];
  aggregationStages: OracleAggregationStage[];
}

// ---------------------------------------------------------------------------
// Price observation model (append-only)
// ---------------------------------------------------------------------------

export interface RawPriceResult {
  value: number;
  unit: string;
  currency: string;
  timestamp: string;
  providerGroup: string;
}

export interface NormalizedPriceResult {
  value: number;
  unit: string;
  currency: string;
}

export interface PriceObservation {
  observationId: string;
  path: Required<BasketPath>;
  commodityKey: string;
  rawValue: number;
  rawUnit: string;
  rawCurrency: string;
  normalizedValue: number;
  normalizedUnit: string;
  normalizedCurrency: string;
  source: OracleSourceRef;
  observedAt: string;
  ingestedAt: string;
}

// ---------------------------------------------------------------------------
// Aggregation
// ---------------------------------------------------------------------------

export interface AggregationWeight {
  path: Required<BasketPath>;
  weight: number;
}

export interface AggregatedPrice {
  level: BasketLevel;
  outputKey: string;
  value: number;
  currency: string;
  method: AggregationMethod;
  inputCount: number;
  computedAt: string;
}

// ---------------------------------------------------------------------------
// Execution result
// ---------------------------------------------------------------------------

export interface OracleExecutionError {
  requestKey: string;
  message: string;
}

export interface OracleExecutionResult {
  planId: string;
  fetchedCount: number;
  failedCount: number;
  errors: OracleExecutionError[];
  aggregatedPrices: AggregatedPrice[];
}

