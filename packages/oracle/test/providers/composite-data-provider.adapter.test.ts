import assert from "node:assert/strict";
import test from "node:test";
import { CompositeDataProviderAdapter } from "../../src/infrastructure/providers/composite-data-provider.adapter";
import {
  DataProviderPort,
} from "../../src/domain/ports/data-provider.port";
import {
  OracleFetchInstruction,
  RawPriceResult,
} from "../../src/domain/types";

class RecordingAdapter implements DataProviderPort {
  public calls: OracleFetchInstruction[] = [];
  constructor(private readonly label: string) {}
  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    this.calls.push(instruction);
    return {
      value: 1,
      unit: this.label,
      currency: "USD",
      timestamp: "2026-04-17T00:00:00Z",
      providerGroup: instruction.providerGroup,
    };
  }
}

function buildInstruction(providerId: string): OracleFetchInstruction {
  return {
    providerGroup: `${providerId}:venue`,
    requestKey: "k",
    targetPath: { regionId: "r", categoryId: "c", goodId: "g" },
    commodityKey: "X",
    source: {
      providerId,
      sourceType: "exchange",
      venue: "v",
      symbol: "s",
      field: "f",
      frequency: "1d",
      currency: "USD",
      timezone: "UTC",
    },
    normalization: { outputUnit: "kg", transforms: ["identity"] },
    aggregationMethod: "last",
  };
}

test("composite dispatches to the registered adapter matching providerId", async () => {
  const yahoo = new RecordingAdapter("yahoo");
  const stooq = new RecordingAdapter("stooq");
  const fred = new RecordingAdapter("fred");
  const wb = new RecordingAdapter("worldbank");
  const composite = new CompositeDataProviderAdapter(
    yahoo as any,
    stooq as any,
    fred as any,
    wb as any,
  );

  const raw = await composite.fetch(buildInstruction("fred"));
  assert.equal(raw.unit, "fred");
  assert.equal(fred.calls.length, 1);
  assert.equal(yahoo.calls.length, 0);
  assert.equal(stooq.calls.length, 0);
  assert.equal(wb.calls.length, 0);
});

test("composite throws on unknown providerId", async () => {
  const yahoo = new RecordingAdapter("yahoo");
  const stooq = new RecordingAdapter("stooq");
  const fred = new RecordingAdapter("fred");
  const wb = new RecordingAdapter("worldbank");
  const composite = new CompositeDataProviderAdapter(
    yahoo as any,
    stooq as any,
    fred as any,
    wb as any,
  );

  await assert.rejects(
    () => composite.fetch(buildInstruction("nonexistent")),
    /No adapter registered/,
  );
});

test("composite keeps stub providerId available for legacy specs", async () => {
  const yahoo = new RecordingAdapter("yahoo");
  const stooq = new RecordingAdapter("stooq");
  const fred = new RecordingAdapter("fred");
  const wb = new RecordingAdapter("worldbank");
  const composite = new CompositeDataProviderAdapter(
    yahoo as any,
    stooq as any,
    fred as any,
    wb as any,
  );

  const raw = await composite.fetch(buildInstruction("stub"));
  assert.equal(raw.value, 0);
});

test("composite exposes register() for ad-hoc providers", async () => {
  const yahoo = new RecordingAdapter("yahoo");
  const stooq = new RecordingAdapter("stooq");
  const fred = new RecordingAdapter("fred");
  const wb = new RecordingAdapter("worldbank");
  const composite = new CompositeDataProviderAdapter(
    yahoo as any,
    stooq as any,
    fred as any,
    wb as any,
  );

  const custom = new RecordingAdapter("custom");
  composite.register("custom", custom);

  const raw = await composite.fetch(buildInstruction("custom"));
  assert.equal(raw.unit, "custom");
  assert.equal(custom.calls.length, 1);
  assert.ok(composite.knownProviderIds().includes("custom"));
});
