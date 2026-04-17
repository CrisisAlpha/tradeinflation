import { Injectable, Logger } from "@nestjs/common";
import { DataProviderPort } from "../../../domain/ports/data-provider.port";
import { OracleFetchInstruction, RawPriceResult } from "../../../domain/types";
import {
  ProviderParseError,
  ProviderResponseError,
} from "./provider-errors";

export const WORLD_BANK_PROVIDER_ID = "worldbank";

interface WbObservation {
  date?: string;
  value?: number | null;
  indicator?: { id?: string; value?: string };
}

// World Bank Indicator API returns a tuple [meta, observations[]]. We treat the
// adapter as a generic "latest value for a global indicator" fetcher; commodity
// pink-sheet coverage is narrow there, but the endpoint is stable and auth-free.
@Injectable()
export class WorldBankAdapter implements DataProviderPort {
  private readonly logger = new Logger(WorldBankAdapter.name);
  private readonly baseUrl = "https://api.worldbank.org/v2";

  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    const symbol = instruction.source.symbol;
    const country = instruction.source.venue || "WLD";
    const url =
      `${this.baseUrl}/country/${encodeURIComponent(country)}` +
      `/indicator/${encodeURIComponent(symbol)}` +
      `?format=json&per_page=1&mrv=1`;

    this.logger.debug(`GET ${url}`);
    const response = await fetch(url);

    if (!response.ok) {
      throw new ProviderResponseError(
        WORLD_BANK_PROVIDER_ID,
        response.status,
        await response.text(),
      );
    }

    const body = (await response.json()) as unknown;
    if (!Array.isArray(body) || body.length < 2 || !Array.isArray(body[1])) {
      throw new ProviderParseError(
        WORLD_BANK_PROVIDER_ID,
        `Unexpected response shape for ${symbol}`,
      );
    }

    const observations = body[1] as WbObservation[];
    const observation = observations.find(
      (o) => typeof o.value === "number" && Number.isFinite(o.value),
    );

    if (!observation || typeof observation.value !== "number") {
      throw new ProviderParseError(
        WORLD_BANK_PROVIDER_ID,
        `No numeric observation for ${symbol}`,
      );
    }

    const dateStr = observation.date ?? new Date().toISOString().slice(0, 10);

    return {
      value: observation.value,
      unit: instruction.source.field,
      currency: instruction.source.currency,
      timestamp: this.normalizeDate(dateStr),
      providerGroup: instruction.providerGroup,
    };
  }

  private normalizeDate(dateStr: string): string {
    if (/^\d{4}$/.test(dateStr)) return `${dateStr}-01-01T00:00:00Z`;
    if (/^\d{4}M\d{2}$/.test(dateStr)) {
      const [year, month] = dateStr.split("M");
      return `${year}-${month}-01T00:00:00Z`;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return `${dateStr}T00:00:00Z`;
    return new Date(dateStr).toISOString();
  }
}
