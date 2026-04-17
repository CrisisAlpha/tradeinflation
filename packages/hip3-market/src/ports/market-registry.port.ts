export const MARKET_REGISTRY_PORT = "MARKET_REGISTRY_PORT";

// MarketParameter holds the knobs a builder-perp exposes. Safe defaults in v1;
// v2 adds a parameter-tuning service behind a new port. All fields other than
// feeRateBps / maxLeverage are dormant until the vehicle-to-venue graduation
// described in ADR-008.
export interface MarketParameter {
  feeRateBps: number;
  maxLeverage: number;
  // Dormant in v1 vehicle mode; populated by a venue-mode adapter only after
  // ADR-008 criteria are met.
  mmIncentiveConfig: MmIncentiveConfig | null;
  insuranceFundPointer: string | null;
  liquidationHookUrl: string | null;
}

export interface MmIncentiveConfig {
  makerRebateBps: number;
  minMonthlyVolume: number;
}

export interface BuilderMarketRecord {
  marketId: string;
  legId: string;
  commodityKey: string;
  oracleSpecId: string;
  parameters: MarketParameter;
  deployedAt: string;
}

export interface MarketRegistryPort {
  register(record: BuilderMarketRecord): Promise<void>;
  findByCommodity(commodityKey: string): Promise<BuilderMarketRecord | null>;
  list(): Promise<BuilderMarketRecord[]>;
}
