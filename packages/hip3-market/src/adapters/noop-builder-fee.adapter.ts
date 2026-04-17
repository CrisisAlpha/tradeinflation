import { Injectable, Logger } from "@nestjs/common";
import {
  BuilderAttribution,
  BuilderFeeApproval,
  BuilderFeePort,
} from "../ports/builder-fee.port";

// In-memory builder-fee adapter. No on-chain calls. Useful for unit tests and
// local dry-runs where we want to confirm the attribution shape flows correctly
// without approving real fees.
@Injectable()
export class NoopBuilderFeeAdapter implements BuilderFeePort {
  private readonly logger = new Logger(NoopBuilderFeeAdapter.name);
  private readonly approvals = new Map<string, BuilderFeeApproval>();

  async approve(input: {
    userAddress: string;
    builderAddress: string;
    maxFeeRate: number;
    signature: string;
  }): Promise<BuilderFeeApproval> {
    const approval: BuilderFeeApproval = {
      userAddress: input.userAddress,
      builderAddress: input.builderAddress,
      maxFeeRate: input.maxFeeRate,
      approvedAt: new Date().toISOString(),
    };
    this.approvals.set(this.key(input.userAddress, input.builderAddress), approval);
    this.logger.log(
      `NOOP approve user=${input.userAddress} builder=${input.builderAddress} maxFeeRate=${input.maxFeeRate}`,
    );
    return approval;
  }

  async getApproval(
    userAddress: string,
    builderAddress: string,
  ): Promise<BuilderFeeApproval | null> {
    return this.approvals.get(this.key(userAddress, builderAddress)) ?? null;
  }

  buildAttribution(
    builderAddress: string,
    feeRate: number,
  ): BuilderAttribution {
    return { builderAddress, feeRate };
  }

  private key(userAddress: string, builderAddress: string): string {
    return `${userAddress.toLowerCase()}::${builderAddress.toLowerCase()}`;
  }
}
