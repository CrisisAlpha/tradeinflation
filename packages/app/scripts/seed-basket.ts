/* eslint-disable no-console */
import {
  STARTER_BASKET_SPECS,
  STARTER_BASKET_TREE,
} from "@tradeinflation/oracle/seed";

// Seeds the starter basket against a running server (default:
// http://localhost:3000). Use with `npm run start:dev`. Standalone ingestion
// without a server is handled by scripts/ingest-once.ts.
const BASE_URL = process.env["TRADEINFLATION_BASE_URL"] ?? "http://localhost:3000";

async function postJson(path: string, body: unknown): Promise<unknown> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(
      `POST ${path} -> HTTP ${response.status}: ${await response.text()}`,
    );
  }
  return response.json();
}

async function main(): Promise<void> {
  console.log(`Seeding starter basket to ${BASE_URL}`);

  await postJson("/baskets/tree", STARTER_BASKET_TREE);
  console.log(`  basket tree upserted (version=${STARTER_BASKET_TREE.version})`);

  for (const spec of STARTER_BASKET_SPECS) {
    await postJson("/oracle/specs", spec);
    console.log(`  oracle spec upserted: ${spec.specId}`);
  }

  console.log(`Done. ${STARTER_BASKET_SPECS.length} specs registered.`);
}

main().catch((err) => {
  console.error(`Seed failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
