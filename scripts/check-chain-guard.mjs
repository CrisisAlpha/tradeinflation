import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

// Chain-edge isolation guard (ADR-007): packages/oracle must remain chain-
// agnostic. This script fails with a clear message if any oracle source file
// imports a Hyperliquid/EVM library. Run by `npm run check` automatically.
//
// Keeps dependencies at zero so the guard is cheap, never skipped, and does
// not share the churn of the eslint plugin ecosystem.

const ORACLE_SRC = resolve(process.cwd(), "packages", "oracle", "src");

const FORBIDDEN_PATTERNS = [
  /from\s+["']viem["']/,
  /from\s+["']viem\//,
  /from\s+["']ethers["']/,
  /from\s+["']ethers\//,
  /from\s+["']@nktkas\/hyperliquid/,
  /from\s+["']@hyperliquid-[^"']+["']/,
  /require\(["']viem/,
  /require\(["']ethers/,
  /require\(["']@nktkas\/hyperliquid/,
  /require\(["']@hyperliquid-/,
];

async function collect(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) files.push(...(await collect(full)));
    else if (e.isFile() && e.name.endsWith(".ts")) files.push(full);
  }
  return files;
}

const files = await collect(ORACLE_SRC);
const offenders = [];

for (const file of files) {
  const contents = await readFile(file, "utf-8");
  for (const rx of FORBIDDEN_PATTERNS) {
    const match = contents.match(rx);
    if (match) {
      offenders.push({ file, match: match[0] });
      break;
    }
  }
}

if (offenders.length > 0) {
  console.error("Chain-edge isolation violation (ADR-007):");
  console.error(
    "  packages/oracle must remain chain-agnostic. Move the offending import",
  );
  console.error("  to packages/hip3-market. Offenders:");
  for (const o of offenders) {
    console.error(`    ${o.file}: ${o.match}`);
  }
  process.exit(1);
}

console.log(
  `chain-edge guard OK (${files.length} file(s) scanned in packages/oracle/src)`,
);
