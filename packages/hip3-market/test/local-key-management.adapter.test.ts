import assert from "node:assert/strict";
import test from "node:test";
import { ConfigService } from "@nestjs/config";
import { LocalKeyManagementAdapter } from "../src/adapters/local-key-management.adapter";

function configWith(map: Record<string, string | undefined>): ConfigService {
  return {
    get: (key: string) => map[key],
  } as unknown as ConfigService;
}

test("LocalKeyManagementAdapter resolves a signer from env var", async () => {
  const adapter = new LocalKeyManagementAdapter(
    configWith({
      HIP3_KEY_ORACLE_SUBMITTER:
        "0x1111111111111111111111111111111111111111111111111111111111111111",
    }),
  );

  const handle = await adapter.getSigner("oracle_submitter");
  assert.equal(handle.role, "oracle_submitter");
  assert.match(handle.address, /^0x[0-9a-fA-F]{40}$/);
});

test("LocalKeyManagementAdapter throws when role env var is missing", async () => {
  const adapter = new LocalKeyManagementAdapter(configWith({}));
  await assert.rejects(
    () => adapter.getSigner("oracle_submitter"),
    /No local key configured/,
  );
});

test("LocalKeyManagementAdapter refuses to boot in production without explicit opt-in", () => {
  assert.throws(
    () =>
      new LocalKeyManagementAdapter(
        configWith({ NODE_ENV: "production" }),
      ),
    /refuses to run in production/,
  );
});

test("LocalKeyManagementAdapter.verify rejects address mismatch", async () => {
  const adapter = new LocalKeyManagementAdapter(
    configWith({
      HIP3_KEY_BUILDER_OPERATOR: "0x" + "a".repeat(64),
    }),
  );
  await assert.rejects(
    () =>
      adapter.verify(
        "builder_operator",
        "0x0000000000000000000000000000000000000000",
      ),
    /Address mismatch/,
  );
});
