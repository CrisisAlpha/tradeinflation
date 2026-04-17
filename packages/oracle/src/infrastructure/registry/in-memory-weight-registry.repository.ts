import { Injectable } from "@nestjs/common";
import { WeightRegistryPort } from "../../domain/ports/weight-registry.port";
import { AggregationWeight } from "../../domain/types";

@Injectable()
export class InMemoryWeightRegistryRepository implements WeightRegistryPort {
  private readonly store = new Map<string, AggregationWeight[]>();

  async setWeights(categoryKey: string, weights: AggregationWeight[]): Promise<void> {
    this.store.set(categoryKey, weights);
  }

  async getWeights(categoryKey: string): Promise<AggregationWeight[]> {
    return this.store.get(categoryKey) ?? [];
  }
}
