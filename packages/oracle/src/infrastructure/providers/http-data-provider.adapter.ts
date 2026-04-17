import { Injectable, Logger } from "@nestjs/common";
import { DataProviderPort } from "../../domain/ports/data-provider.port";
import { OracleFetchInstruction, RawPriceResult } from "../../domain/types";

interface ProviderConfig {
  baseUrl: string;
  pathTemplate: string;
}

const DEFAULT_CONFIGS: Record<string, ProviderConfig> = {};

@Injectable()
export class HttpDataProviderAdapter implements DataProviderPort {
  private readonly logger = new Logger(HttpDataProviderAdapter.name);

  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    const config = DEFAULT_CONFIGS[instruction.providerGroup];

    if (!config) {
      this.logger.warn(
        `No HTTP config for provider group ${instruction.providerGroup}; returning stub.`,
      );
      return this.stubResult(instruction);
    }

    const url = this.buildUrl(config, instruction);
    this.logger.log(`Fetching ${url}`);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status} from ${url}: ${await response.text()}`,
      );
    }

    const body = (await response.json()) as Record<string, unknown>;

    return {
      value: Number(body["price"] ?? body["value"] ?? 0),
      unit: String(body["unit"] ?? instruction.source.field),
      currency: String(body["currency"] ?? instruction.source.currency),
      timestamp: String(body["timestamp"] ?? new Date().toISOString()),
      providerGroup: instruction.providerGroup,
    };
  }

  private buildUrl(
    config: ProviderConfig,
    instruction: OracleFetchInstruction,
  ): string {
    return config.pathTemplate
      .replace("{{baseUrl}}", config.baseUrl)
      .replace("{{symbol}}", instruction.source.symbol)
      .replace("{{field}}", instruction.source.field);
  }

  private stubResult(instruction: OracleFetchInstruction): RawPriceResult {
    return {
      value: 0,
      unit: instruction.source.field,
      currency: instruction.source.currency,
      timestamp: new Date().toISOString(),
      providerGroup: instruction.providerGroup,
    };
  }
}
