import { Inject, Injectable } from "@nestjs/common";
import { CURRENCY_PORT, CurrencyPort } from "@/domain/ports/currency.port";
import { NormalizationRule, NormalizedPriceResult, RawPriceResult } from "@/domain/types";

const UNIT_FACTORS: Record<string, number> = {
  "kg:g": 1000,
  "g:kg": 0.001,
  "lb:kg": 0.453592,
  "kg:lb": 2.20462,
  "mt:kg": 1000,
  "kg:mt": 0.001,
  "bu:kg": 27.2155,
  "kg:bu": 0.0367437,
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

      const unitKey = `${unit}:${rule.outputUnit}`;
      const factor = UNIT_FACTORS[unitKey];
      if (transform === "unit_convert" && factor !== undefined) {
        value *= factor;
        unit = rule.outputUnit;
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
