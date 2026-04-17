import assert from "node:assert/strict";
import test from "node:test";
import { ConfigService } from "@nestjs/config";
import {
  HyperliquidWsAdapter,
  WsLike,
} from "../src/adapters/hyperliquid-ws.adapter";
import { WsMessage } from "../src/ports/hyperliquid-ws.port";

class FakeSocket implements WsLike {
  public sent: string[] = [];
  public closed = false;
  public onopen: ((ev: unknown) => void) | null = null;
  public onmessage: ((ev: { data: string | Buffer }) => void) | null = null;
  public onerror: ((ev: unknown) => void) | null = null;
  public onclose: ((ev: unknown) => void) | null = null;

  send(data: string): void {
    this.sent.push(data);
  }

  close(): void {
    this.closed = true;
    queueMicrotask(() => this.onclose?.(undefined));
  }

  deliver(message: unknown): void {
    this.onmessage?.({ data: JSON.stringify(message) });
  }

  open(): void {
    this.onopen?.(undefined);
  }
}

function configWith(map: Record<string, string>): ConfigService {
  return { get: (key: string) => map[key] } as unknown as ConfigService;
}

test("HyperliquidWsAdapter requests snapshot+subscribe on open", async () => {
  const fake = new FakeSocket();
  const adapter = new HyperliquidWsAdapter(configWith({}), {
    wsFactory: () => fake,
  });

  await adapter.subscribe(["book:btc"], () => {});
  fake.open();

  assert.equal(fake.sent.length, 2);
  assert.match(fake.sent[0]!, /"method":"snapshot"/);
  assert.match(fake.sent[1]!, /"method":"subscribe"/);
  assert.match(fake.sent[0]!, /book:btc/);
});

test("HyperliquidWsAdapter emits gap_detected when delta skips a sequence", async () => {
  const fake = new FakeSocket();
  const events: WsMessage[] = [];
  const adapter = new HyperliquidWsAdapter(configWith({}), {
    wsFactory: () => fake,
  });

  await adapter.subscribe(["ticker:eth"], (m) => events.push(m));
  fake.open();

  fake.deliver({
    channel: "ticker:eth",
    kind: "snapshot",
    sequence: 10,
    payload: {},
  });
  fake.deliver({
    channel: "ticker:eth",
    kind: "delta",
    sequence: 11,
    payload: {},
  });
  fake.deliver({
    channel: "ticker:eth",
    kind: "delta",
    sequence: 15,
    payload: {},
  });

  const gap = events.find((e) => e.kind === "gap_detected");
  assert.ok(gap, `expected a gap_detected event, got ${JSON.stringify(events)}`);
  if (gap?.kind === "gap_detected") {
    assert.equal(gap.lastSeen, 11);
    assert.equal(gap.nextSeen, 15);
  }
});

test("HyperliquidWsAdapter emits reconciled on fresh snapshot after a prior sequence", async () => {
  const fake = new FakeSocket();
  const events: WsMessage[] = [];
  const adapter = new HyperliquidWsAdapter(configWith({}), {
    wsFactory: () => fake,
  });

  await adapter.subscribe(["trades:sol"], (m) => events.push(m));
  fake.open();

  fake.deliver({
    channel: "trades:sol",
    kind: "snapshot",
    sequence: 1,
    payload: {},
  });
  fake.deliver({
    channel: "trades:sol",
    kind: "snapshot",
    sequence: 20,
    payload: {},
  });

  assert.ok(events.some((e) => e.kind === "reconciled"));
});

test("HyperliquidWsAdapter schedules exponential backoff reconnect on close", async () => {
  const fakes: FakeSocket[] = [];
  const adapter = new HyperliquidWsAdapter(configWith({}), {
    wsFactory: () => {
      const f = new FakeSocket();
      fakes.push(f);
      return f;
    },
    minReconnectMs: 1,
    maxReconnectMs: 4,
  });

  await adapter.subscribe(["a"], () => {});
  fakes[0]!.open();
  fakes[0]!.close();
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(
    fakes.length >= 2,
    `expected reconnect to create a second socket, got ${fakes.length}`,
  );
  await adapter.close();
});
