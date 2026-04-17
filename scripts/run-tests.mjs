import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

// Discovers every *.test.ts under packages/*/test/ (recursive) and runs them via
// `node --test` with ts-node registered so emitDecoratorMetadata works. tsx /
// esbuild drop that metadata and break Nest DI in integration tests.

const ROOT = process.cwd();
const PACKAGES_ROOT = resolve(ROOT, "packages");

async function discoverTests(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      // Skip testnet opt-in suites (run via the per-package test:testnet script).
      if (entry.name === "testnet" || entry.name === "node_modules") continue;
      files.push(...(await discoverTests(full)));
    } else if (entry.isFile() && entry.name.endsWith(".test.ts")) {
      files.push(full);
    }
  }
  return files;
}

async function listPackageTestDirs() {
  const entries = await readdir(PACKAGES_ROOT, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory())
    .map((e) => join(PACKAGES_ROOT, e.name, "test"));
}

const testDirs = await listPackageTestDirs();
const files = [];
for (const dir of testDirs) {
  files.push(...(await discoverTests(dir)));
}

if (files.length === 0) {
  console.error(`No .test.ts files found under packages/*/test`);
  process.exit(1);
}

const args = [
  "--require",
  "ts-node/register",
  "--require",
  "tsconfig-paths/register",
  "--test",
  ...files,
];

const child = spawn(process.execPath, args, {
  stdio: "inherit",
  env: {
    ...process.env,
    TS_NODE_TRANSPILE_ONLY: "true",
    TS_NODE_PROJECT: resolve(ROOT, "tsconfig.paths.json"),
  },
});

child.on("exit", (code) => {
  process.exit(code ?? 1);
});
