import assert from "node:assert/strict";
import test from "node:test";
import { YahooFinanceAdapter } from "../../src/infrastructure/providers/sources/yahoo-finance.adapter";
import { ProviderParseError } from "../../src/infrastructure/providers/sources/provider-errors";
import { OracleFetchInstruction } from "../../src/domain/types";
import { installFetchStub, loadFixture, stubResponse } from "../helpers/fetch-stub";

function buildInstruction(): OracleFetchInstruction {
  return {
    providerGroup: "yahoo:nymex",
    requestKey: "CL=F:usd_per_bbl:us:energy:wti",
    targetPath: { regionId: "us", categoryId: "energy", goodId: "wti" },
    commodityKey: "US_ENERGY_WTI",
    source: {
      providerId: "yahoo",
      sourceType: "exchange",
      venue: "nymex",
      symbol: "CL=F",
      field: "usd_per_bbl",
      frequency: "1d",
      currency: "USD",
      timezone: "America/New_York",
    },
    normalization: { outputUnit: "bbl", transforms: ["identity"] },
    aggregationMethod: "last",
  };
}

test("yahoo adapter parses v7/quote response for CL=F", async () => {
  const fixture = await loadFixture("providers/yahoo-cl.json");
  const stub = installFetchStub(async () => stubResponse({ body: fixture }));
  try {
    const adapter = new YahooFinanceAdapter();
    const raw = await adapter.fetch(buildInstruction());

    assert.equal(raw.value, 82.45);
    assert.equal(raw.unit, "usd_per_bbl");
    assert.equal(raw.currency, "USD");
    assert.equal(raw.providerGroup, "yahoo:nymex");
    assert.equal(raw.timestamp, new Date(1713369600 * 1000).toISOString());
    assert.equal(stub.calls.length, 1);
    assert.ok(
      stub.calls[0]!.includes("symbols=CL%3DF"),
      `URL should url-encode the symbol, got ${stub.calls[0]}`,
    );
  } finally {
    stub.restore();
  }
});

test("yahoo adapter throws ProviderParseError on missing price", async () => {
  const stub = installFetchStub(async () =>
    stubResponse({ body: JSON.stringify({ quoteResponse: { result: [] } }) }),
  );
  try {
    const adapter = new YahooFinanceAdapter();
    await assert.rejects(
      () => adapter.fetch(buildInstruction()),
      (err: Error) => err instanceof ProviderParseError,
    );
  } finally {
    stub.restore();
  }
});
