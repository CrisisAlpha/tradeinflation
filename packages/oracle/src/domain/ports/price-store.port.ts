import { BasketPath, PriceObservation } from "../types";

export const PRICE_STORE_PORT = "PRICE_STORE_PORT";

export interface PriceStorePort {
  append(observation: PriceObservation): Promise<void>;
  queryLatest(path: Required<BasketPath>): Promise<PriceObservation | null>;
  queryRange(
    path: Required<BasketPath>,
    from: string,
    to: string,
  ): Promise<PriceObservation[]>;
}
