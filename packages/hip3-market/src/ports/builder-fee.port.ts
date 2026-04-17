export const BUILDER_FEE_PORT = "BUILDER_FEE_PORT";

export interface BuilderFeeApproval {
  userAddress: string;
  builderAddress: string;
  maxFeeRate: number;
  approvedAt: string;
}

export interface BuilderAttribution {
  builderAddress: string;
  feeRate: number;
}

export interface BuilderFeePort {
  // Caller (user wallet) signs and posts an approveBuilderFee message; adapter
  // proxies to Hyperliquid. Returns the server-observed approval record.
  approve(input: {
    userAddress: string;
    builderAddress: string;
    maxFeeRate: number;
    signature: string;
  }): Promise<BuilderFeeApproval>;

  // Reads the current approval (null if none or revoked).
  getApproval(userAddress: string, builderAddress: string): Promise<BuilderFeeApproval | null>;

  // Produces the attribution block to embed in an order (the 'builder.b' and
  // 'builder.f' fields documented in the Hyperliquid API).
  buildAttribution(builderAddress: string, feeRate: number): BuilderAttribution;
}
