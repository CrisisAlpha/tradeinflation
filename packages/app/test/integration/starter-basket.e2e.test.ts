import assert from "node:assert/strict";
import test from "node:test";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { INestApplicationContext } from "@nestjs/common";
import { BasketsService, OracleService } from "@tradeinflation/oracle/nest";
import {
  STARTER_BASKET_SPECS,
  STARTER_BASKET_TREE,
} from "@tradeinflation/oracle/seed";
import { AppModule } from "../../src/app.module";
import {
  installFetchStub,
  loadFixture,
  stubResponse,
} from "../helpers/fetch-stub";

// Prices keyed by Yahoo symbol. The e2e assertion only requires positive
// normalized aggregations, so exact values need only to be non-zero and
// distinguishable between commodities.
const YAHOO_PRICE_BY_SYMBOL: Record<string, number> = {
  "ZC=F": 438.75,
  "ZW=F": 612.5,
  "ZS=F": 1155.25,
  "LE=F": 185.3,
  "CL=F": 82.45,
  "GC=F": 2345.6,
  "HG=F": 412.75,
};

function yahooBody(symbol: string, price: number): string {
  return JSON.stringify({
    quoteResponse: {
      result: [
        {
          symbol,
          regularMarketPrice: price,
          regularMarketTime: 1713369600,
          currency: "USD",
        },
      ],
      error: null,
    },
  });
}

async function buildApp(): Promise<INestApplicationContext> {
  return NestFactory.createApplicationContext(AppModule, {
    logger: ["error", "warn"],
  });
}

test("end-to-end: starter basket seeds, executes, and aggregates with fixtures", async () => {
  process.env["FRED_API_KEY"] = "test-key";
  const fredFixture = await loadFixture("providers/fred-ppiaco.json");

  const stub = installFetchStub(async (url) => {
    if (url.includes("query1.finance.yahoo.com")) {
      for (const symbol of Object.keys(YAHOO_PRICE_BY_SYMBOL)) {
        const encoded = encodeURIComponent(symbol);
        if (url.includes(`symbols=${encoded}`) || url.includes(`symbols=${symbol}`)) {
          return stubResponse({
            body: yahooBody(symbol, YAHOO_PRICE_BY_SYMBOL[symbol]!),
          });
        }
      }
      throw new Error(`No yahoo fixture configured for URL ${url}`);
    }

    if (url.includes("api.stlouisfed.org")) {
      return stubResponse({ body: fredFixture });
    }

    throw new Error(`Unexpected URL in test: ${url}`);
  });

  const app = await buildApp();
  try {
    const baskets = app.get(BasketsService);
    const oracle = app.get(OracleService);

    await baskets.upsertTree({
      version: STARTER_BASKET_TREE.version,
      regions: STARTER_BASKET_TREE.regions,
    });
    for (const spec of STARTER_BASKET_SPECS) {
      await oracle.upsertSpec(spec);
    }

    const result = await oracle.execute({
      regionId: "us",
      includeDescendants: true,
      targetCurrency: "USD",
    });

    assert.equal(result.fetchedCount, STARTER_BASKET_SPECS.length, "all specs fetched");
    assert.equal(result.failedCount, 0, `failures: ${JSON.stringify(result.errors)}`);

    const byKey = new Map(result.aggregatedPrices.map((p) => [p.outputKey, p]));
    for (const category of ["grains", "livestock", "energy", "metals", "macro"]) {
      const agg = byKey.get(`us/${category}`);
      assert.ok(agg, `missing category aggregation for us/${category}`);
      assert.ok(
        agg!.value > 0,
        `expected positive aggregated value for us/${category}, got ${agg!.value}`,
      );
    }

    const region = byKey.get("us");
    assert.ok(region, "missing region-level aggregation for us");
    assert.ok(region!.value > 0, `expected positive region value, got ${region!.value}`);

    // Sanity: every Yahoo symbol and FRED series was actually requested.
    for (const symbol of Object.keys(YAHOO_PRICE_BY_SYMBOL)) {
      const encoded = encodeURIComponent(symbol);
      const called = stub.calls.some((u) => u.includes(encoded));
      assert.ok(called, `yahoo symbol ${symbol} was not fetched`);
    }
    assert.ok(
      stub.calls.some((u) => u.includes("series_id=PPIACO")),
      "FRED PPIACO was not fetched",
    );
  } finally {
    await app.close();
    stub.restore();
    delete process.env["FRED_API_KEY"];
  }
});
