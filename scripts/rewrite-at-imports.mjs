import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

// One-shot helper: rewrites `@/X` imports inside a package's src/ to relative
// paths. Used during the monorepo migration so that cross-package type
// checking does not require per-package tsconfig paths magic.

const pkgRoot = process.argv[2];
if (!pkgRoot) {
  console.error("Usage: node scripts/rewrite-at-imports.mjs <packages/name>");
  process.exit(1);
}

const SRC = resolve(process.cwd(), pkgRoot, "src");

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

function toRelative(fromFile, atPath) {
  const absTarget = join(SRC, atPath);
  let rel = relative(dirname(fromFile), absTarget).replace(/\\/g, "/");
  if (!rel.startsWith(".")) rel = "./" + rel;
  return rel;
}

const files = await collect(SRC);
let touched = 0;

for (const file of files) {
  const contents = await readFile(file, "utf-8");
  let changed = false;

  const rewritten = contents.replace(
    /(from\s+["']|require\(["'])@\/([^"']+)(["'])/g,
    (_full, prefix, atPath, suffix) => {
      changed = true;
      return `${prefix}${toRelative(file, atPath)}${suffix}`;
    },
  );

  if (changed) {
    await writeFile(file, rewritten, "utf-8");
    touched += 1;
  }
}

console.log(`Rewrote @/ imports in ${touched} file(s) under ${pkgRoot}/src`);
