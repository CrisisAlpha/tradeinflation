import { Injectable, Logger } from "@nestjs/common";
import { DataProviderPort } from "../../../domain/ports/data-provider.port";
import { OracleFetchInstruction, RawPriceResult } from "../../../domain/types";
import {
  ProviderParseError,
  ProviderResponseError,
} from "./provider-errors";

export const STOOQ_PROVIDER_ID = "stooq";

@Injectable()
export class StooqAdapter implements DataProviderPort {
  private readonly logger = new Logger(StooqAdapter.name);
  private readonly baseUrl = "https://stooq.com/q/l/";

  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    const symbol = instruction.source.symbol;
    const url =
      `${this.baseUrl}?s=${encodeURIComponent(symbol)}&f=sd2t2ohlcv&h&e=csv`;

    this.logger.debug(`GET ${url}`);
    const response = await fetch(url);

    if (!response.ok) {
      throw new ProviderResponseError(
        STOOQ_PROVIDER_ID,
        response.status,
        await response.text(),
      );
    }

    const csv = await response.text();
    const { close, dateIso } = this.parseCsv(csv, symbol);

    return {
      value: close,
      unit: instruction.source.field,
      currency: instruction.source.currency,
      timestamp: dateIso,
      providerGroup: instruction.providerGroup,
    };
  }

  private parseCsv(
    csv: string,
    symbol: string,
  ): { close: number; dateIso: string } {
    const lines = csv.trim().split(/\r?\n/);
    if (lines.length < 2) {
      throw new ProviderParseError(
        STOOQ_PROVIDER_ID,
        `CSV missing data row for ${symbol}: ${csv}`,
      );
    }

    const header = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
    const row = lines[1]!.split(",");

    const idx = (name: string): number => header.indexOf(name);
    const closeIdx = idx("close");
    const dateIdx = idx("date");
    const timeIdx = idx("time");

    if (closeIdx < 0 || dateIdx < 0) {
      throw new ProviderParseError(
        STOOQ_PROVIDER_ID,
        `Unexpected header [${header.join(",")}] for ${symbol}`,
      );
    }

    const closeRaw = row[closeIdx]?.trim();
    if (!closeRaw || closeRaw === "N/D") {
      throw new ProviderParseError(
        STOOQ_PROVIDER_ID,
        `No close value for ${symbol}`,
      );
    }

    const close = Number(closeRaw);
    if (!Number.isFinite(close)) {
      throw new ProviderParseError(
        STOOQ_PROVIDER_ID,
        `Non-numeric close "${closeRaw}" for ${symbol}`,
      );
    }

    const dateStr = row[dateIdx]?.trim() ?? "";
    const timeStr = timeIdx >= 0 ? row[timeIdx]?.trim() ?? "00:00:00" : "00:00:00";
    const dateIso = `${dateStr}T${timeStr}Z`;

    return { close, dateIso };
  }
}
