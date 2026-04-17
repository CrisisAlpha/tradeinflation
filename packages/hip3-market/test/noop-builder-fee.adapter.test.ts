import assert from "node:assert/strict";
import test from "node:test";
import { NoopBuilderFeeAdapter } from "../src/adapters/noop-builder-fee.adapter";

test("NoopBuilderFeeAdapter round-trips approvals and builds attribution", async () => {
  const adapter = new NoopBuilderFeeAdapter();
  const approval = await adapter.approve({
    userAddress: "0xUser",
    builderAddress: "0xBuilder",
    maxFeeRate: 10,
    signature: "0xdeadbeef",
  });

  assert.equal(approval.userAddress, "0xUser");
  assert.equal(approval.maxFeeRate, 10);

  const found = await adapter.getApproval("0xUSER", "0xBUILDER");
  assert.ok(found, "approval lookup should be case-insensitive");

  const attribution = adapter.buildAttribution("0xBuilder", 7);
  assert.deepEqual(attribution, { builderAddress: "0xBuilder", feeRate: 7 });
});

test("NoopBuilderFeeAdapter returns null for unknown approvals", async () => {
  const adapter = new NoopBuilderFeeAdapter();
  const result = await adapter.getApproval("0xNone", "0xNone");
  assert.equal(result, null);
});
