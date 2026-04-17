export const ORACLE_SUBMITTER_PORT = "ORACLE_SUBMITTER_PORT";

export interface OracleUpdate {
  marketId: string;
  legId: string;
  value: number;
  observedAt: string;
  nonce: number;
}

export interface OracleSubmissionReceipt {
  marketId: string;
  legId: string;
  nonce: number;
  submittedAt: string;
  providerRef?: string;
}

export interface OracleSubmitterPort {
  submit(update: OracleUpdate): Promise<OracleSubmissionReceipt>;
  // Idempotent retry must be safe: same (marketId, legId, nonce) must not
  // double-post a value.
  retry(update: OracleUpdate): Promise<OracleSubmissionReceipt>;
}
