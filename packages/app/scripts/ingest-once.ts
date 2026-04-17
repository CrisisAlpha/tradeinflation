/* eslint-disable no-console */
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../src/app.module";
import { BasketsService, OracleService } from "@tradeinflation/oracle/nest";
import {
  STARTER_BASKET_SPECS,
  STARTER_BASKET_TREE,
} from "@tradeinflation/oracle/seed";

// One-shot local pipeline: boots the Nest application as a standalone context,
// seeds the starter basket into the in-memory registry, runs a single end-to-end
// execution, prints the result, and exits.
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["log", "warn", "error"],
  });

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

    console.log(
      `Seeded ${STARTER_BASKET_SPECS.length} specs under region=us. ` +
        `Executing full basket with targetCurrency=USD...`,
    );

    const result = await oracle.execute({
      regionId: "us",
      includeDescendants: true,
      targetCurrency: "USD",
    });

    console.log(JSON.stringify(result, null, 2));
  } finally {
    await app.close();
  }
}

main().catch((err) => {
  console.error(`Ingest failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
