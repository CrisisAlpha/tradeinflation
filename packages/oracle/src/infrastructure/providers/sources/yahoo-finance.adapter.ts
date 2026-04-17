import { Injectable, Logger } from "@nestjs/common";
import { DataProviderPort } from "../../../domain/ports/data-provider.port";
import { OracleFetchInstruction, RawPriceResult } from "../../../domain/types";
import {
  ProviderParseError,
  ProviderResponseError,
} from "./provider-errors";

interface YahooQuote {
  regularMarketPrice?: number;
  regularMarketTime?: number;
  currency?: string;
}

interface YahooQuoteResponse {
  quoteResponse?: {
    result?: YahooQuote[];
    error?: unknown;
  };
}

export const YAHOO_PROVIDER_ID = "yahoo";

@Injectable()
export class YahooFinanceAdapter implements DataProviderPort {
  private readonly logger = new Logger(YahooFinanceAdapter.name);
  private readonly baseUrl = "https://query1.finance.yahoo.com/v7/quote";

  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    const symbol = instruction.source.symbol;
    const url = `${this.baseUrl}?symbols=${encodeURIComponent(symbol)}`;

    this.logger.debug(`GET ${url}`);
    const response = await fetch(url, {
      headers: {
        // Yahoo rejects default Node UA. A browser-shaped UA keeps the endpoint
        // accessible; failure here still surfaces as ProviderResponseError.
        "User-Agent":
          "Mozilla/5.0 (compatible; tradeinflation/1.0; +https://tradeinflation.local)",
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new ProviderResponseError(
        YAHOO_PROVIDER_ID,
        response.status,
        await response.text(),
      );
    }

    const body = (await response.json()) as YahooQuoteResponse;
    const quote = body.quoteResponse?.result?.[0];

    if (!quote || typeof quote.regularMarketPrice !== "number") {
      throw new ProviderParseError(
        YAHOO_PROVIDER_ID,
        `No regularMarketPrice for symbol ${symbol}`,
      );
    }

    const timestamp = quote.regularMarketTime
      ? new Date(quote.regularMarketTime * 1000).toISOString()
      : new Date().toISOString();

    return {
      value: quote.regularMarketPrice,
      unit: instruction.source.field,
      currency: quote.currency ?? instruction.source.currency,
      timestamp,
      providerGroup: instruction.providerGroup,
    };
  }
}
