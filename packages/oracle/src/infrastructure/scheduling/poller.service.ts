import { Inject, Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import {
  ORACLE_SPEC_REGISTRY_PORT,
  OracleSpecRegistryPort,
} from "../../domain/ports/oracle-spec-registry.port";
import { OracleService } from "../../oracle/oracle.service";

type Tier = "intraday" | "daily" | "monthly";

const TIER_FREQUENCIES: Record<Tier, string[]> = {
  intraday: ["tick", "1s", "10s", "30s", "1m", "5m", "15m", "30m", "1h"],
  daily: ["1d", "1w"],
  monthly: ["1mo", "1q", "1y"],
};

@Injectable()
export class PollerService {
  private readonly logger = new Logger(PollerService.name);

  constructor(
    @Inject(ORACLE_SPEC_REGISTRY_PORT)
    private readonly specRegistry: OracleSpecRegistryPort,
    private readonly oracleService: OracleService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES, { name: "poll-intraday" })
  async pollIntraday(): Promise<void> {
    await this.runTier("intraday", "USD");
  }

  @Cron("30 23 * * *", { name: "poll-daily", timeZone: "UTC" })
  async pollDaily(): Promise<void> {
    await this.runTier("daily", "USD");
  }

  @Cron("0 3 1 * *", { name: "poll-monthly", timeZone: "UTC" })
  async pollMonthly(): Promise<void> {
    await this.runTier("monthly", "USD");
  }

  async runTier(tier: Tier, targetCurrency: string): Promise<void> {
    const specs = await this.specRegistry.list();
    const matching = specs.filter((spec) =>
      this.matchesTier(tier, spec.source.frequency),
    );

    if (matching.length === 0) {
      this.logger.debug(`Tier ${tier}: no specs match; skipping.`);
      return;
    }

    this.logger.log(`Tier ${tier}: executing ${matching.length} spec(s).`);

    // Execute each matching spec individually so tier isolation is preserved;
    // a monthly macro feed should not be repulled on an intraday tick.
    for (const spec of matching) {
      try {
        const result = await this.oracleService.execute({
          regionId: spec.path.regionId,
          categoryId: spec.path.categoryId,
          goodId: spec.path.goodId,
          includeDescendants: false,
          targetCurrency,
        });
        this.logger.debug(
          `Tier ${tier} ${spec.specId}: fetched=${result.fetchedCount} failed=${result.failedCount}`,
        );
      } catch (err) {
        this.logger.error(
          `Tier ${tier} ${spec.specId} failed: ${(err as Error).message}`,
        );
      }
    }
  }

  private matchesTier(tier: Tier, frequency: string): boolean {
    return TIER_FREQUENCIES[tier].includes(frequency.toLowerCase());
  }
}
