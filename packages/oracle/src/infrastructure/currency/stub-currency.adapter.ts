import { Injectable, Logger } from "@nestjs/common";
import { CurrencyPort } from "../../domain/ports/currency.port";

const STUB_RATES: Record<string, number> = {
  "USD:USD": 1,
  "CNY:USD": 0.14,
  "USD:CNY": 7.1,
  "EUR:USD": 1.08,
  "USD:EUR": 0.93,
  "GBP:USD": 1.27,
  "USD:GBP": 0.79,
};

@Injectable()
export class StubCurrencyAdapter implements CurrencyPort {
  private readonly logger = new Logger(StubCurrencyAdapter.name);

  async convert(value: number, from: string, to: string): Promise<number> {
    if (from === to) return value;

    const key = `${from}:${to}`;
    const rate = STUB_RATES[key];

    if (rate === undefined) {
      this.logger.warn(`No stub rate for ${key}; returning value unchanged.`);
      return value;
    }

    return value * rate;
  }
}
