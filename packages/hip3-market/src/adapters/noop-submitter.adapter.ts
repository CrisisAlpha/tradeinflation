import { Injectable, Logger } from "@nestjs/common";
import {
  OracleSubmissionReceipt,
  OracleSubmitterPort,
  OracleUpdate,
} from "../ports/oracle-submitter.port";

// NoopSubmitterAdapter: never signs, never posts. Logs every would-be submission
// and returns a deterministic receipt. Default in v1 so we can exercise the full
// pipeline without touching Hyperliquid. Swap in PythonSidecarSubmitterAdapter
// for testnet; a production adapter must replace this before mainnet.
@Injectable()
export class NoopSubmitterAdapter implements OracleSubmitterPort {
  private readonly logger = new Logger(NoopSubmitterAdapter.name);

  async submit(update: OracleUpdate): Promise<OracleSubmissionReceipt> {
    this.logger.log(
      `NOOP submit marketId=${update.marketId} legId=${update.legId} ` +
        `value=${update.value} nonce=${update.nonce}`,
    );
    return this.receipt(update, "noop-submit");
  }

  async retry(update: OracleUpdate): Promise<OracleSubmissionReceipt> {
    this.logger.log(
      `NOOP retry marketId=${update.marketId} legId=${update.legId} ` +
        `nonce=${update.nonce}`,
    );
    return this.receipt(update, "noop-retry");
  }

  private receipt(
    update: OracleUpdate,
    providerRef: string,
  ): OracleSubmissionReceipt {
    return {
      marketId: update.marketId,
      legId: update.legId,
      nonce: update.nonce,
      submittedAt: new Date().toISOString(),
      providerRef,
    };
  }
}
