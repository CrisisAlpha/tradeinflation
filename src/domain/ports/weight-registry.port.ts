import { AggregationWeight } from "../types";

export const WEIGHT_REGISTRY_PORT = "WEIGHT_REGISTRY_PORT";

export interface WeightRegistryPort {
  setWeights(categoryKey: string, weights: AggregationWeight[]): Promise<void>;
  getWeights(categoryKey: string): Promise<AggregationWeight[]>;
}
