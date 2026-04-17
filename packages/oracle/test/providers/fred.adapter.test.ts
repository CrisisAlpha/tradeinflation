import assert from "node:assert/strict";
import test from "node:test";
import { ConfigService } from "@nestjs/config";
import { FredAdapter } from "../../src/infrastructure/providers/sources/fred.adapter";
import {
  ProviderUnavailableError,
} from "../../src/infrastructure/providers/sources/provider-errors";
import { OracleFetchInstruction } from "../../src/domain/types";
import { installFetchStub, loadFixture, stubResponse } from "../helpers/fetch-stub";

function buildInstruction(): OracleFetchInstruction {
  return {
    providerGroup: "fred:fred",
    requestKey: "PPIACO:index:us:macro:ppi_all_commodities",
    targetPath: {
      regionId: "us",
      categoryId: "macro",
      goodId: "ppi_all_commodities",
    },
    commodityKey: "US_MACRO_PPI_ALL",
    source: {
      providerId: "fred",
      sourceType: "index",
      venue: "fred",
      symbol: "PPIACO",
      field: "index",
      frequency: "1mo",
      currency: "USD",
      timezone: "America/New_York",
    },
    normalization: { outputUnit: "index", transforms: ["identity"] },
    aggregationMethod: "last",
  };
}

function configWith(apiKey: string | undefined): ConfigService {
  return {
    get: (key: string) => (key === "FRED_API_KEY" ? apiKey : undefined),
  } as unknown as ConfigService;
}

test("fred adapter parses latest observation", async () => {
  const fixture = await loadFixture("providers/fred-ppiaco.json");
  const stub = installFetchStub(async () => stubResponse({ body: fixture }));
  try {
    const adapter = new FredAdapter(configWith("test-key"));
    const raw = await adapter.fetch(buildInstruction());

    assert.equal(raw.value, 264.812);
    assert.equal(raw.unit, "index");
    assert.equal(raw.currency, "USD");
    assert.equal(raw.timestamp, "2026-03-01T00:00:00Z");
    assert.ok(
      stub.calls[0]!.includes("series_id=PPIACO"),
      `URL should include series_id=PPIACO, got ${stub.calls[0]}`,
    );
    assert.ok(
      stub.calls[0]!.includes("api_key=test-key"),
      `URL should include api_key, got ${stub.calls[0]}`,
    );
  } finally {
    stub.restore();
  }
});

test("fred adapter throws ProviderUnavailableError when api key missing", async () => {
  const adapter = new FredAdapter(configWith(undefined));
  await assert.rejects(
    () => adapter.fetch(buildInstruction()),
    (err: Error) => err instanceof ProviderUnavailableError,
  );
});
