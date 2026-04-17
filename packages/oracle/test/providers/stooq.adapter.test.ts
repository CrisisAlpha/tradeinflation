import assert from "node:assert/strict";
import test from "node:test";
import { StooqAdapter } from "../../src/infrastructure/providers/sources/stooq.adapter";
import { ProviderParseError } from "../../src/infrastructure/providers/sources/provider-errors";
import { OracleFetchInstruction } from "../../src/domain/types";
import { installFetchStub, loadFixture, stubResponse } from "../helpers/fetch-stub";

function buildInstruction(): OracleFetchInstruction {
  return {
    providerGroup: "stooq:nymex",
    requestKey: "cl.f:close:us:energy:wti",
    targetPath: { regionId: "us", categoryId: "energy", goodId: "wti" },
    commodityKey: "US_ENERGY_WTI",
    source: {
      providerId: "stooq",
      sourceType: "exchange",
      venue: "nymex",
      symbol: "cl.f",
      field: "usd_per_bbl",
      frequency: "1d",
      currency: "USD",
      timezone: "UTC",
    },
    normalization: { outputUnit: "bbl", transforms: ["identity"] },
    aggregationMethod: "last",
  };
}

test("stooq adapter parses CSV row", async () => {
  const fixture = await loadFixture("providers/stooq-cl.csv");
  const stub = installFetchStub(async () =>
    stubResponse({ body: fixture, contentType: "text/csv" }),
  );
  try {
    const adapter = new StooqAdapter();
    const raw = await adapter.fetch(buildInstruction());

    assert.equal(raw.value, 82.45);
    assert.equal(raw.unit, "usd_per_bbl");
    assert.equal(raw.currency, "USD");
    assert.equal(raw.timestamp, "2026-04-16T22:00:00Z");
  } finally {
    stub.restore();
  }
});

test("stooq adapter throws on N/D close", async () => {
  const badCsv =
    "Symbol,Date,Time,Open,High,Low,Close,Volume\ncl.f,N/D,N/D,N/D,N/D,N/D,N/D,N/D\n";
  const stub = installFetchStub(async () =>
    stubResponse({ body: badCsv, contentType: "text/csv" }),
  );
  try {
    const adapter = new StooqAdapter();
    await assert.rejects(
      () => adapter.fetch(buildInstruction()),
      (err: Error) => err instanceof ProviderParseError,
    );
  } finally {
    stub.restore();
  }
});
