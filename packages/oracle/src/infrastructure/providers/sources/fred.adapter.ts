import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DataProviderPort } from "../../../domain/ports/data-provider.port";
import { OracleFetchInstruction, RawPriceResult } from "../../../domain/types";
import {
  ProviderParseError,
  ProviderResponseError,
  ProviderUnavailableError,
} from "./provider-errors";

export const FRED_PROVIDER_ID = "fred";

interface FredObservation {
  date: string;
  value: string;
}

interface FredResponse {
  observations?: FredObservation[];
}

@Injectable()
export class FredAdapter implements DataProviderPort {
  private readonly logger = new Logger(FredAdapter.name);
  private readonly baseUrl = "https://api.stlouisfed.org/fred/series/observations";

  constructor(private readonly configService: ConfigService) {}

  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    const apiKey = this.configService.get<string>("FRED_API_KEY");
    if (!apiKey) {
      throw new ProviderUnavailableError(
        FRED_PROVIDER_ID,
        "FRED_API_KEY is not set; cannot call FRED",
      );
    }

    const symbol = instruction.source.symbol;
    const url =
      `${this.baseUrl}?series_id=${encodeURIComponent(symbol)}` +
      `&api_key=${encodeURIComponent(apiKey)}` +
      `&file_type=json&sort_order=desc&limit=1`;

    this.logger.debug(`GET ${this.baseUrl}?series_id=${symbol}&...`);
    const response = await fetch(url);

    if (!response.ok) {
      throw new ProviderResponseError(
        FRED_PROVIDER_ID,
        response.status,
        await response.text(),
      );
    }

    const body = (await response.json()) as FredResponse;
    const observation = body.observations?.[0];

    if (!observation || observation.value === "." || observation.value === "") {
      throw new ProviderParseError(
        FRED_PROVIDER_ID,
        `No usable observation for ${symbol}`,
      );
    }

    const value = Number(observation.value);
    if (!Number.isFinite(value)) {
      throw new ProviderParseError(
        FRED_PROVIDER_ID,
        `Non-numeric value "${observation.value}" for ${symbol}`,
      );
    }

    return {
      value,
      unit: instruction.source.field,
      currency: instruction.source.currency,
      timestamp: `${observation.date}T00:00:00Z`,
      providerGroup: instruction.providerGroup,
    };
  }
}
