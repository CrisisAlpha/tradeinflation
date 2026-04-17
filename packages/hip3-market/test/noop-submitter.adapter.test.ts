import assert from "node:assert/strict";
import test from "node:test";
import { NoopSubmitterAdapter } from "../src/adapters/noop-submitter.adapter";

test("NoopSubmitterAdapter.submit returns a deterministic receipt echoing the update", async () => {
  const adapter = new NoopSubmitterAdapter();
  const receipt = await adapter.submit({
    marketId: "us-energy-wti",
    legId: "wti-spot",
    value: 82.45,
    observedAt: "2026-04-17T00:00:00Z",
    nonce: 7,
  });

  assert.equal(receipt.marketId, "us-energy-wti");
  assert.equal(receipt.legId, "wti-spot");
  assert.equal(receipt.nonce, 7);
  assert.equal(receipt.providerRef, "noop-submit");
  assert.ok(receipt.submittedAt);
});

test("NoopSubmitterAdapter.retry marks receipt as retry", async () => {
  const adapter = new NoopSubmitterAdapter();
  const receipt = await adapter.retry({
    marketId: "m",
    legId: "l",
    value: 1,
    observedAt: "2026-04-17T00:00:00Z",
    nonce: 1,
  });
  assert.equal(receipt.providerRef, "noop-retry");
});
