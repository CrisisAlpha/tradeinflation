import { Inject, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { BASKET_REGISTRY_PORT, BasketRegistryPort } from "../domain/ports/basket-registry.port";
import {
  ORACLE_SPEC_REGISTRY_PORT,
  OracleSpecRegistryPort,
} from "../domain/ports/oracle-spec-registry.port";
import {
  WEIGHT_REGISTRY_PORT,
  WeightRegistryPort,
} from "../domain/ports/weight-registry.port";
import {
  AggregationWeight,
  OracleAggregationStage,
  OracleCommoditySpec,
  OracleExecutionResult,
  OracleFetchInstruction,
  OracleOrchestrationPlan,
  OracleProviderBatch,
} from "../domain/types";
import { BuildOrchestrationPlanDto } from "./dto/build-orchestration-plan.dto";
import { ExecutePlanDto } from "./dto/execute-plan.dto";
import { UpsertOracleSpecDto } from "./dto/upsert-oracle-spec.dto";
import { OracleExecutorService } from "./oracle-executor.service";

@Injectable()
export class OracleService {
  constructor(
    @Inject(BASKET_REGISTRY_PORT)
    private readonly basketRegistry: BasketRegistryPort,
    @Inject(ORACLE_SPEC_REGISTRY_PORT)
    private readonly oracleSpecRegistry: OracleSpecRegistryPort,
    @Inject(WEIGHT_REGISTRY_PORT)
    private readonly weightRegistry: WeightRegistryPort,
    private readonly oracleExecutor: OracleExecutorService,
  ) {}

  async upsertSpec(input: UpsertOracleSpecDto): Promise<OracleCommoditySpec> {
    const spec: OracleCommoditySpec = {
      specId: input.specId,
      path: input.path,
      commodityKey: input.commodityKey,
      source: input.source,
      normalization: input.normalization,
      aggregationMethod: input.aggregationMethod,
    };

    await this.oracleSpecRegistry.upsert(spec);
    return spec;
  }

  async listSpecs(): Promise<OracleCommoditySpec[]> {
    return this.oracleSpecRegistry.list();
  }

  async buildPlan(input: BuildOrchestrationPlanDto): Promise<OracleOrchestrationPlan> {
    const goods = await this.basketRegistry.resolveGoods(
      {
        regionId: input.regionId,
        categoryId: input.categoryId,
        goodId: input.goodId,
      },
      input.includeDescendants,
    );

    const instructions: OracleFetchInstruction[] = [];
    const missingSpecs: OracleOrchestrationPlan["missingSpecs"] = [];

    for (const good of goods) {
      const spec = await this.oracleSpecRegistry.findByPath(good.path);

      if (!spec) {
        missingSpecs.push(good.path);
        continue;
      }

      instructions.push({
        providerGroup: `${spec.source.providerId}:${spec.source.venue}`,
        requestKey: `${spec.source.symbol}:${spec.source.field}:${spec.path.regionId}:${spec.path.categoryId}:${spec.path.goodId}`,
        targetPath: spec.path,
        commodityKey: spec.commodityKey,
        source: spec.source,
        normalization: spec.normalization,
        aggregationMethod: spec.aggregationMethod,
      });
    }

    return {
      planId: randomUUID(),
      generatedAt: new Date().toISOString(),
      scope: {
        path: {
          regionId: input.regionId,
          categoryId: input.categoryId,
          goodId: input.goodId,
        },
        includeDescendants: input.includeDescendants,
        asOf: input.asOf,
      },
      resolvedGoods: goods.length,
      missingSpecs,
      providerBatches: this.groupProviderBatches(instructions),
      aggregationStages: this.buildAggregationStages(instructions),
    };
  }

  private groupProviderBatches(
    instructions: OracleFetchInstruction[],
  ): OracleProviderBatch[] {
    const buckets = new Map<string, OracleFetchInstruction[]>();

    for (const instruction of instructions) {
      const current = buckets.get(instruction.providerGroup) ?? [];
      current.push(instruction);
      buckets.set(instruction.providerGroup, current);
    }

    return [...buckets.entries()].map(([providerGroup, requests]) => ({
      providerGroup,
      requests,
    }));
  }

  private buildAggregationStages(
    instructions: OracleFetchInstruction[],
  ): OracleAggregationStage[] {
    const categoryStages = new Map<string, string[]>();
    const regionStages = new Map<string, string[]>();

    for (const instruction of instructions) {
      const goodKey = this.goodKey(instruction.targetPath);
      const categoryKey = this.categoryKey(instruction.targetPath);
      const regionKey = this.regionKey(instruction.targetPath);

      categoryStages.set(categoryKey, [...(categoryStages.get(categoryKey) ?? []), goodKey]);
      regionStages.set(regionKey, [...(regionStages.get(regionKey) ?? []), categoryKey]);
    }

    const stages: OracleAggregationStage[] = [
      ...[...categoryStages.entries()].map(([outputKey, inputKeys]) => ({
        level: "category" as const,
        outputKey,
        inputKeys: Array.from(new Set(inputKeys)),
      })),
      ...[...regionStages.entries()].map(([outputKey, inputKeys]) => ({
        level: "region" as const,
        outputKey,
        inputKeys: Array.from(new Set(inputKeys)),
      })),
    ];

    return stages;
  }

  private goodKey(path: OracleCommoditySpec["path"]): string {
    return `${path.regionId}/${path.categoryId}/${path.goodId}`;
  }

  private categoryKey(path: OracleCommoditySpec["path"]): string {
    return `${path.regionId}/${path.categoryId}`;
  }

  private regionKey(path: OracleCommoditySpec["path"]): string {
    return path.regionId;
  }

  async execute(input: ExecutePlanDto): Promise<OracleExecutionResult> {
    const plan = await this.buildPlan({
      regionId: input.regionId,
      categoryId: input.categoryId,
      goodId: input.goodId,
      includeDescendants: input.includeDescendants,
      asOf: input.asOf,
    });

    return this.oracleExecutor.execute(plan, input.targetCurrency);
  }

  async setWeights(
    categoryKey: string,
    weights: AggregationWeight[],
  ): Promise<void> {
    await this.weightRegistry.setWeights(categoryKey, weights);
  }
}
