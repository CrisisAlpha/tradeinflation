import { Inject, Injectable } from "@nestjs/common";
import { CURRENCY_PORT, CurrencyPort } from "../../domain/ports/currency.port";
import { NormalizationRule, NormalizedPriceResult, RawPriceResult } from "../../domain/types";

const UNIT_FACTORS: Record<string, number> = {
  "kg:g": 1000,
  "g:kg": 0.001,
  "lb:kg": 0.453592,
  "kg:lb": 2.20462,
  "mt:kg": 1000,
  "kg:mt": 0.001,
  "bu:kg": 27.2155,
  "kg:bu": 0.0367437,
  "oz:g": 31.1035,
  "g:oz": 0.0321507,
  "oz:kg": 0.0311035,
  "kg:oz": 32.1507,
  "bbl:L": 158.987,
  "L:bbl": 0.00628981,
};

@Injectable()
export class NormalizationService {
  constructor(
    @Inject(CURRENCY_PORT)
    private readonly currencyPort: CurrencyPort,
  ) {}

  async normalize(
    raw: RawPriceResult,
    rule: NormalizationRule,
    targetCurrency: string,
  ): Promise<NormalizedPriceResult> {
    let value = raw.value;
    let unit = raw.unit;
    let currency = raw.currency;

    for (const transform of rule.transforms) {
      if (transform === "identity") continue;

      if (transform === "unit_convert") {
        const factor = UNIT_FACTORS[`${unit}:${rule.outputUnit}`];
        if (factor !== undefined) {
          value *= factor;
          unit = rule.outputUnit;
        }
        continue;
      }

      if (transform === "currency_convert") {
        value = await this.currencyPort.convert(value, currency, targetCurrency);
        currency = targetCurrency;
        continue;
      }

      if (transform.startsWith("scale:")) {
        const scaleFactor = parseFloat(transform.slice("scale:".length));
        if (!isNaN(scaleFactor)) {
          value *= scaleFactor;
        }
        continue;
      }

      if (transform.startsWith("rename:")) {
        // Rename the working unit without touching the value; useful when the
        // raw unit carries a pricing convention (e.g. "cents_per_bu") that a
        // preceding scale has already unwound into a base unit (e.g. "bu").
        const newUnit = transform.slice("rename:".length).trim();
        if (newUnit.length > 0) {
          unit = newUnit;
        }
        continue;
      }
    }

    if (unit !== rule.outputUnit) {
      const factor = UNIT_FACTORS[`${unit}:${rule.outputUnit}`];
      if (factor !== undefined) {
        value *= factor;
        unit = rule.outputUnit;
      }
    }

    if (currency !== targetCurrency) {
      value = await this.currencyPort.convert(value, currency, targetCurrency);
      currency = targetCurrency;
    }

    return { value, unit, currency };
  }
}
