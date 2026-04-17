import assert from "node:assert/strict";
import test from "node:test";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { BasketsService, OracleService } from "@tradeinflation/oracle/nest";
import {
  STARTER_BASKET_SPECS,
  STARTER_BASKET_TREE,
} from "@tradeinflation/oracle/seed";
import {
  MARKET_REGISTRY_PORT,
  type MarketRegistryPort,
} from "@tradeinflation/hip3-market";
import { AppModule } from "../src/app.module";
import { RecommendationService } from "../src/recommendation/recommendation.service";
import {
  installFetchStub,
  loadFixture,
  stubResponse,
} from "./helpers/fetch-stub";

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

const PRICES: Record<string, number> = {
  "ZC=F": 438.75,
  "ZW=F": 612.5,
  "ZS=F": 1155.25,
  "LE=F": 185.3,
  "CL=F": 82.45,
  "GC=F": 2345.6,
  "HG=F": 412.75,
};

test("RecommendationService builds a scoped hedge recommendation with mixed HIP-3 coverage", async () => {
  process.env["FRED_API_KEY"] = "test-key";
  const fredFixture = await loadFixture("providers/fred-ppiaco.json");

  const stub = installFetchStub(async (url) => {
    if (url.includes("query1.finance.yahoo.com")) {
      for (const symbol of Object.keys(PRICES)) {
        const encoded = encodeURIComponent(symbol);
        if (url.includes(`symbols=${encoded}`) || url.includes(`symbols=${symbol}`)) {
          return stubResponse({ body: yahooBody(symbol, PRICES[symbol]!) });
        }
      }
      throw new Error(`No yahoo fixture for ${url}`);
    }
    if (url.includes("api.stlouisfed.org")) {
      return stubResponse({ body: fredFixture });
    }
    throw new Error(`Unexpected URL: ${url}`);
  });

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["error"],
  });

  try {
    const baskets = app.get(BasketsService);
    const oracle = app.get(OracleService);
    const marketRegistry = app.get<MarketRegistryPort>(MARKET_REGISTRY_PORT);
    const recommendations = app.get(RecommendationService);

    await baskets.upsertTree({
      version: STARTER_BASKET_TREE.version,
      regions: STARTER_BASKET_TREE.regions,
    });
    for (const spec of STARTER_BASKET_SPECS) {
      await oracle.upsertSpec(spec);
    }

    // Register a HIP-3 market for corn only so we can assert mixed coverage.
    await marketRegistry.register({
      marketId: "hl-us-corn",
      legId: "zc-continuous",
      commodityKey: "US_GRAINS_CORN",
      oracleSpecId: "us-grains-corn",
      parameters: {
        feeRateBps: 5,
        maxLeverage: 10,
        mmIncentiveConfig: null,
        insuranceFundPointer: null,
        liquidationHookUrl: null,
      },
      deployedAt: "2026-04-17T00:00:00Z",
    });

    const rec = await recommendations.build({
      regionId: "us",
      categoryId: "grains",
      targetCurrency: "USD",
    });

    assert.equal(rec.scope.regionId, "us");
    assert.equal(rec.scope.categoryId, "grains");
    assert.equal(rec.legs.length, 3, "grains should have 3 legs (corn/wheat/soybean)");

    const corn = rec.legs.find((l) => l.commodityKey === "US_GRAINS_CORN");
    assert.ok(corn, "corn leg missing");
    assert.equal(corn!.marketId, "hl-us-corn");
    assert.ok(corn!.confidence >= 0.8, "corn confidence should reflect HIP-3 coverage");

    const wheat = rec.legs.find((l) => l.commodityKey === "US_GRAINS_WHEAT");
    assert.ok(wheat);
    assert.equal(wheat!.marketId, null, "wheat has no HIP-3 market yet");
    assert.ok(wheat!.confidence < 0.8, "wheat confidence should be lower than corn's");

    assert.ok(rec.explainability.sourceSpecs.includes("us-grains-corn"));
    assert.ok(rec.legs.every((l) => l.referencePrice > 0));
  } finally {
    await app.close();
    stub.restore();
    delete process.env["FRED_API_KEY"];
  }
});
