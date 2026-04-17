import { Inject, Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  DATA_PROVIDER_PORT,
  DataProviderPort,
} from "../domain/ports/data-provider.port";
import { PRICE_STORE_PORT, PriceStorePort } from "../domain/ports/price-store.port";
import {
  OracleExecutionError,
  OracleExecutionResult,
  OracleFetchInstruction,
  OracleOrchestrationPlan,
  PriceObservation,
} from "../domain/types";
import { NormalizationService } from "./pipeline/normalization.service";
import { AggregationService } from "./pipeline/aggregation.service";

@Injectable()
export class OracleExecutorService {
  private readonly logger = new Logger(OracleExecutorService.name);

  constructor(
    @Inject(DATA_PROVIDER_PORT)
    private readonly dataProvider: DataProviderPort,
    @Inject(PRICE_STORE_PORT)
    private readonly priceStore: PriceStorePort,
    private readonly normalizationService: NormalizationService,
    private readonly aggregationService: AggregationService,
  ) {}

  async execute(
    plan: OracleOrchestrationPlan,
    targetCurrency: string,
  ): Promise<OracleExecutionResult> {
    let fetchedCount = 0;
    const errors: OracleExecutionError[] = [];

    for (const batch of plan.providerBatches) {
      const results = await Promise.allSettled(
        batch.requests.map((instruction) => this.fetchAndStore(instruction, targetCurrency)),
      );

      for (let i = 0; i < results.length; i++) {
        const result = results[i]!;
        if (result.status === "fulfilled") {
          fetchedCount++;
        } else {
          errors.push({
            requestKey: batch.requests[i]!.requestKey,
            message: result.reason instanceof Error
              ? result.reason.message
              : String(result.reason),
          });
        }
      }
    }

    const aggregationMethod = plan.providerBatches[0]?.requests[0]?.aggregationMethod ?? "equal_weight";
    const aggregatedPrices = await this.aggregationService.aggregate(
      plan.aggregationStages,
      aggregationMethod,
      targetCurrency,
    );

    return {
      planId: plan.planId,
      fetchedCount,
      failedCount: errors.length,
      errors,
      aggregatedPrices,
    };
  }

  private async fetchAndStore(
    instruction: OracleFetchInstruction,
    targetCurrency: string,
  ): Promise<void> {
    this.logger.debug(`Fetching ${instruction.requestKey}`);

    const raw = await this.dataProvider.fetch(instruction);

    const normalized = await this.normalizationService.normalize(
      raw,
      instruction.normalization,
      targetCurrency,
    );

    const observation: PriceObservation = {
      observationId: randomUUID(),
      path: instruction.targetPath,
      commodityKey: instruction.commodityKey,
      rawValue: raw.value,
      rawUnit: raw.unit,
      rawCurrency: raw.currency,
      normalizedValue: normalized.value,
      normalizedUnit: normalized.unit,
      normalizedCurrency: normalized.currency,
      source: instruction.source,
      observedAt: raw.timestamp,
      ingestedAt: new Date().toISOString(),
    };

    await this.priceStore.append(observation);
  }
}
