import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  KeyManagementPort,
  KeyRole,
  SignerHandle,
} from "../ports/key-management.port";

// Env-var based signer for local dev. Reads keys from HIP3_KEY_<ROLE>. Throws
// if NODE_ENV=production unless HIP3_ALLOW_ENV_KEYS=1 is explicitly set - we do
// not want someone accidentally shipping a production build with env-var keys.
@Injectable()
export class LocalKeyManagementAdapter implements KeyManagementPort {
  private readonly logger = new Logger(LocalKeyManagementAdapter.name);

  constructor(private readonly configService: ConfigService) {
    if (
      this.configService.get<string>("NODE_ENV") === "production" &&
      this.configService.get<string>("HIP3_ALLOW_ENV_KEYS") !== "1"
    ) {
      throw new Error(
        "LocalKeyManagementAdapter refuses to run in production without HIP3_ALLOW_ENV_KEYS=1. Use a KMS adapter instead.",
      );
    }
  }

  async getSigner(role: KeyRole): Promise<SignerHandle> {
    const key = this.configService.get<string>(this.envVarFor(role));
    if (!key) {
      throw new Error(
        `No local key configured for role=${role} (expected env var ${this.envVarFor(role)})`,
      );
    }
    const address = this.deriveAddress(key);
    this.logger.debug(`Resolved local signer for role=${role} address=${address}`);
    return {
      role,
      address,
      sign: async (_domain, _types, _message) => {
        throw new Error(
          "LocalKeyManagementAdapter.sign is intentionally not implemented. " +
            "Wire a signing backend (viem, noble-curves, or a Python sidecar) in a concrete adapter.",
        );
      },
    };
  }

  async verify(role: KeyRole, expectedAddress?: string): Promise<{ address: string }> {
    const handle = await this.getSigner(role);
    if (expectedAddress && handle.address.toLowerCase() !== expectedAddress.toLowerCase()) {
      throw new Error(
        `Address mismatch for role=${role}: expected ${expectedAddress} got ${handle.address}`,
      );
    }
    return { address: handle.address };
  }

  private envVarFor(role: KeyRole): string {
    switch (role) {
      case "oracle_submitter":
        return "HIP3_KEY_ORACLE_SUBMITTER";
      case "builder_operator":
        return "HIP3_KEY_BUILDER_OPERATOR";
      case "market_deployer":
        return "HIP3_KEY_MARKET_DEPLOYER";
    }
  }

  // Placeholder address derivation. Real implementation uses secp256k1 (viem
  // privateKeyToAccount or @noble/curves). Kept intentionally fake here so this
  // file contains zero chain-specific dependencies and can be compiled / tested
  // without them. Concrete signing lives in the Python-sidecar adapter.
  private deriveAddress(key: string): string {
    const suffix = key.replace(/^0x/, "").slice(-40).padStart(40, "0");
    return `0x${suffix}`;
  }
}
