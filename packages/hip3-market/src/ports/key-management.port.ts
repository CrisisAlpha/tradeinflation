export const KEY_MANAGEMENT_PORT = "KEY_MANAGEMENT_PORT";

export type KeyRole = "oracle_submitter" | "builder_operator" | "market_deployer";

export interface KeyManagementPort {
  // Returns an opaque signer handle the submitter adapter uses to sign without
  // ever seeing raw bytes. Implementations range from env-var keys (dev) to
  // KMS/HSM (production).
  getSigner(role: KeyRole): Promise<SignerHandle>;

  // A health probe: confirms the key for `role` is reachable and the public
  // address matches `expectedAddress` if provided. Used during boot.
  verify(role: KeyRole, expectedAddress?: string): Promise<{ address: string }>;
}

export interface SignerHandle {
  address: string;
  role: KeyRole;
  // Adapter-specific: called by the submitter to produce an EIP-712 signature
  // for the given domain + typed data.
  sign(
    domain: Record<string, unknown>,
    types: Record<string, unknown>,
    message: Record<string, unknown>,
  ): Promise<string>;
}
