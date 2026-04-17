import { Body, Controller, Get, Post } from "@nestjs/common";
import {
  AggregationWeight,
  OracleCommoditySpec,
  OracleExecutionResult,
  OracleOrchestrationPlan,
} from "../domain/types";
import { BuildOrchestrationPlanDto } from "./dto/build-orchestration-plan.dto";
import { ExecutePlanDto } from "./dto/execute-plan.dto";
import { SetWeightsDto } from "./dto/set-weights.dto";
import { UpsertOracleSpecDto } from "./dto/upsert-oracle-spec.dto";
import { OracleService } from "./oracle.service";

@Controller("oracle")
export class OracleController {
  constructor(private readonly oracleService: OracleService) {}

  @Post("specs")
  async upsertSpec(@Body() input: UpsertOracleSpecDto): Promise<OracleCommoditySpec> {
    return this.oracleService.upsertSpec(input);
  }

  @Get("specs")
  async listSpecs(): Promise<OracleCommoditySpec[]> {
    return this.oracleService.listSpecs();
  }

  @Post("plans")
  async buildPlan(@Body() input: BuildOrchestrationPlanDto): Promise<OracleOrchestrationPlan> {
    return this.oracleService.buildPlan(input);
  }

  @Post("execute")
  async execute(@Body() input: ExecutePlanDto): Promise<OracleExecutionResult> {
    return this.oracleService.execute(input);
  }

  @Post("weights")
  async setWeights(@Body() input: SetWeightsDto): Promise<{ categoryKey: string; count: number }> {
    await this.oracleService.setWeights(input.categoryKey, input.weights);
    return { categoryKey: input.categoryKey, count: input.weights.length };
  }
}
