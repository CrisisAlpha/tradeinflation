import assert from "node:assert/strict";
import test from "node:test";
import { NormalizationService } from "../src/oracle/pipeline/normalization.service";
import { StubCurrencyAdapter } from "../src/infrastructure/currency/stub-currency.adapter";
import { RawPriceResult, NormalizationRule } from "../src/domain/types";

function buildService(): NormalizationService {
  return new NormalizationService(new StubCurrencyAdapter());
}

test("identity transform passes value through unchanged", async () => {
  const service = buildService();
  const raw: RawPriceResult = {
    value: 100, unit: "kg", currency: "USD", timestamp: "2026-04-01T00:00:00Z", providerGroup: "test",
  };
  const rule: NormalizationRule = { outputUnit: "kg", transforms: ["identity"] };
  const result = await service.normalize(raw, rule, "USD");

  assert.equal(result.value, 100);
  assert.equal(result.unit, "kg");
  assert.equal(result.currency, "USD");
});

test("unit_convert transforms lb to kg", async () => {
  const service = buildService();
  const raw: RawPriceResult = {
    value: 100, unit: "lb", currency: "USD", timestamp: "2026-04-01T00:00:00Z", providerGroup: "test",
  };
  const rule: NormalizationRule = { outputUnit: "kg", transforms: ["unit_convert"] };
  const result = await service.normalize(raw, rule, "USD");

  assert.ok(Math.abs(result.value - 45.3592) < 0.01);
  assert.equal(result.unit, "kg");
});

test("currency_convert transforms CNY to USD", async () => {
  const service = buildService();
  const raw: RawPriceResult = {
    value: 710, unit: "kg", currency: "CNY", timestamp: "2026-04-01T00:00:00Z", providerGroup: "test",
  };
  const rule: NormalizationRule = { outputUnit: "kg", transforms: ["currency_convert"] };
  const result = await service.normalize(raw, rule, "USD");

  assert.ok(Math.abs(result.value - 99.4) < 0.5);
  assert.equal(result.currency, "USD");
});

test("scale transform applies multiplier", async () => {
  const service = buildService();
  const raw: RawPriceResult = {
    value: 50, unit: "kg", currency: "USD", timestamp: "2026-04-01T00:00:00Z", providerGroup: "test",
  };
  const rule: NormalizationRule = { outputUnit: "kg", transforms: ["scale:2"] };
  const result = await service.normalize(raw, rule, "USD");

  assert.equal(result.value, 100);
});

test("chained transforms apply in sequence", async () => {
  const service = buildService();
  const raw: RawPriceResult = {
    value: 100, unit: "lb", currency: "CNY", timestamp: "2026-04-01T00:00:00Z", providerGroup: "test",
  };
  const rule: NormalizationRule = { outputUnit: "kg", transforms: ["unit_convert", "currency_convert"] };
  const result = await service.normalize(raw, rule, "USD");

  assert.equal(result.unit, "kg");
  assert.equal(result.currency, "USD");
  assert.ok(result.value > 0);
});
