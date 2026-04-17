import { Inject, Injectable } from "@nestjs/common";
import { PRICE_STORE_PORT, PriceStorePort } from "../../domain/ports/price-store.port";
import { WEIGHT_REGISTRY_PORT, WeightRegistryPort } from "../../domain/ports/weight-registry.port";
import {
  AggregatedPrice,
  AggregationMethod,
  BasketPath,
  OracleAggregationStage,
  PriceObservation,
} from "../../domain/types";

@Injectable()
export class AggregationService {
  constructor(
    @Inject(PRICE_STORE_PORT)
    private readonly priceStore: PriceStorePort,
    @Inject(WEIGHT_REGISTRY_PORT)
    private readonly weightRegistry: WeightRegistryPort,
  ) {}

  async aggregate(
    stages: OracleAggregationStage[],
    method: AggregationMethod,
    targetCurrency: string,
  ): Promise<AggregatedPrice[]> {
    const results: AggregatedPrice[] = [];

    const categoryStages = stages.filter((s) => s.level === "category");
    for (const stage of categoryStages) {
      const result = await this.aggregateStage(stage, method, targetCurrency);
      if (result) results.push(result);
    }

    const regionStages = stages.filter((s) => s.level === "region");
    for (const stage of regionStages) {
      const categoryPrices = results.filter(
        (r) => r.level === "category" && stage.inputKeys.includes(r.outputKey),
      );
      if (categoryPrices.length === 0) continue;

      const value =
        categoryPrices.reduce((sum, p) => sum + p.value, 0) / categoryPrices.length;

      results.push({
        level: "region",
        outputKey: stage.outputKey,
        value,
        currency: targetCurrency,
        method,
        inputCount: categoryPrices.length,
        computedAt: new Date().toISOString(),
      });
    }

    return results;
  }

  private async aggregateStage(
    stage: OracleAggregationStage,
    method: AggregationMethod,
    targetCurrency: string,
  ): Promise<AggregatedPrice | null> {
    const observations: PriceObservation[] = [];

    for (const inputKey of stage.inputKeys) {
      const path = this.parseGoodKey(inputKey);
      if (!path) continue;
      const obs = await this.priceStore.queryLatest(path);
      if (obs) observations.push(obs);
    }

    if (observations.length === 0) return null;

    this.guardCurrencyAlignment(observations, targetCurrency);

    const value = await this.computeValue(observations, method, stage.outputKey);

    return {
      level: stage.level,
      outputKey: stage.outputKey,
      value,
      currency: targetCurrency,
      method,
      inputCount: observations.length,
      computedAt: new Date().toISOString(),
    };
  }

  private async computeValue(
    observations: PriceObservation[],
    method: AggregationMethod,
    stageKey: string,
  ): Promise<number> {
    if (method === "last") {
      const sorted = [...observations].sort((a, b) =>
        b.observedAt.localeCompare(a.observedAt),
      );
      return sorted[0]!.normalizedValue;
    }

    if (method === "custom_weight") {
      const weights = await this.weightRegistry.getWeights(stageKey);
      if (weights.length > 0) {
        return this.weightedAverage(observations, weights);
      }
    }

    return (
      observations.reduce((sum, obs) => sum + obs.normalizedValue, 0) /
      observations.length
    );
  }

  private weightedAverage(
    observations: PriceObservation[],
    weights: { path: Required<BasketPath>; weight: number }[],
  ): number {
    let totalWeight = 0;
    let weightedSum = 0;

    for (const obs of observations) {
      const w = weights.find(
        (entry) =>
          entry.path.regionId === obs.path.regionId &&
          entry.path.categoryId === obs.path.categoryId &&
          entry.path.goodId === obs.path.goodId,
      );
      const weight = w?.weight ?? 1;
      weightedSum += obs.normalizedValue * weight;
      totalWeight += weight;
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 0;
  }

  private guardCurrencyAlignment(
    observations: PriceObservation[],
    targetCurrency: string,
  ): void {
    const mismatched = observations.filter(
      (obs) => obs.normalizedCurrency !== targetCurrency,
    );
    if (mismatched.length > 0) {
      const keys = mismatched.map(
        (o) => `${o.path.regionId}/${o.path.categoryId}/${o.path.goodId}`,
      );
      throw new Error(
        `Currency mismatch: expected ${targetCurrency} but found misaligned observations for [${keys.join(", ")}]. Run normalization with currency_convert first.`,
      );
    }
  }

  private parseGoodKey(key: string): Required<BasketPath> | null {
    const parts = key.split("/");
    if (parts.length !== 3) return null;
    return {
      regionId: parts[0]!,
      categoryId: parts[1]!,
      goodId: parts[2]!,
    };
  }
}
