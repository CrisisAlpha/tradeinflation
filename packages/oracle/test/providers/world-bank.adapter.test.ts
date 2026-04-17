import assert from "node:assert/strict";
import test from "node:test";
import { WorldBankAdapter } from "../../src/infrastructure/providers/sources/world-bank.adapter";
import { ProviderParseError } from "../../src/infrastructure/providers/sources/provider-errors";
import { OracleFetchInstruction } from "../../src/domain/types";
import { installFetchStub, loadFixture, stubResponse } from "../helpers/fetch-stub";

function buildInstruction(): OracleFetchInstruction {
  return {
    providerGroup: "worldbank:WLD",
    requestKey: "NY.GDP.MKTP.CD:value:wld:macro:gdp",
    targetPath: { regionId: "wld", categoryId: "macro", goodId: "gdp" },
    commodityKey: "WLD_MACRO_GDP",
    source: {
      providerId: "worldbank",
      sourceType: "index",
      venue: "WLD",
      symbol: "NY.GDP.MKTP.CD",
      field: "usd",
      frequency: "1y",
      currency: "USD",
      timezone: "UTC",
    },
    normalization: { outputUnit: "usd", transforms: ["identity"] },
    aggregationMethod: "last",
  };
}

test("worldbank adapter parses indicator response", async () => {
  const fixture = await loadFixture("providers/worldbank-gdp.json");
  const stub = installFetchStub(async () => stubResponse({ body: fixture }));
  try {
    const adapter = new WorldBankAdapter();
    const raw = await adapter.fetch(buildInstruction());

    assert.equal(raw.value, 105435539000000);
    assert.equal(raw.unit, "usd");
    assert.equal(raw.currency, "USD");
    assert.equal(raw.timestamp, "2023-01-01T00:00:00Z");
    assert.ok(
      stub.calls[0]!.includes("/country/WLD/indicator/NY.GDP.MKTP.CD"),
      `URL should include country and indicator, got ${stub.calls[0]}`,
    );
  } finally {
    stub.restore();
  }
});

test("worldbank adapter rejects empty observation set", async () => {
  const stub = installFetchStub(async () =>
    stubResponse({ body: JSON.stringify([{ page: 1 }, []]) }),
  );
  try {
    const adapter = new WorldBankAdapter();
    await assert.rejects(
      () => adapter.fetch(buildInstruction()),
      (err: Error) => err instanceof ProviderParseError,
    );
  } finally {
    stub.restore();
  }
});
