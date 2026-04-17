import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  HyperliquidWsPort,
  WsListener,
  WsMessage,
} from "../ports/hyperliquid-ws.port";

// Minimal WebSocket client shape. We avoid taking a runtime dep on the `ws`
// package here; consumers must provide a factory that returns a value matching
// this contract. Node 22 has a native WebSocket global that satisfies it.
export interface WsLike {
  send(data: string): void;
  close(): void;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: string | Buffer }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onclose: ((ev: unknown) => void) | null;
}

export type WsFactory = (url: string) => WsLike;

export interface HyperliquidWsOptions {
  url?: string;
  // Millisecond backoff bounds for reconnect. Exponential between min and max.
  minReconnectMs?: number;
  maxReconnectMs?: number;
  // Injected for testability. Defaults to globalThis.WebSocket (Node 22+).
  wsFactory?: WsFactory;
}

// HyperliquidWsAdapter: snapshot-on-connect, gap detection via per-channel
// sequence numbers, exponential backoff reconnect. The adapter emits a
// `gap_detected` then `reconciled` pair across a reconnect so consumers can
// invalidate cached state and replay from the fresh snapshot.
@Injectable()
export class HyperliquidWsAdapter implements HyperliquidWsPort {
  private readonly logger = new Logger(HyperliquidWsAdapter.name);
  private readonly url: string;
  private readonly minReconnectMs: number;
  private readonly maxReconnectMs: number;
  private readonly wsFactory: WsFactory;

  private socket: WsLike | null = null;
  private listener: WsListener | null = null;
  private readonly channels = new Set<string>();
  private readonly lastSequence = new Map<string, number>();
  private reconnectAttempt = 0;
  private closing = false;
  private reconnectTimer: NodeJS.Timeout | null = null;

  constructor(
    configService: ConfigService,
    options: HyperliquidWsOptions = {},
  ) {
    this.url =
      options.url ??
      configService.get<string>("HYPERLIQUID_WS_URL") ??
      "wss://api.hyperliquid.xyz/ws";
    this.minReconnectMs = options.minReconnectMs ?? 500;
    this.maxReconnectMs = options.maxReconnectMs ?? 30_000;
    this.wsFactory =
      options.wsFactory ??
      ((url: string) => {
        const Ctor = (globalThis as { WebSocket?: new (url: string) => WsLike })
          .WebSocket;
        if (!Ctor) {
          throw new Error(
            "globalThis.WebSocket is unavailable. Provide options.wsFactory or upgrade Node.",
          );
        }
        return new Ctor(url);
      });
  }

  async subscribe(channels: string[], listener: WsListener): Promise<void> {
    this.listener = listener;
    for (const c of channels) this.channels.add(c);
    await this.connect();
  }

  async unsubscribe(channels: string[]): Promise<void> {
    for (const c of channels) this.channels.delete(c);
    if (this.socket) {
      this.safeSend({ method: "unsubscribe", channels });
    }
  }

  async close(): Promise<void> {
    this.closing = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.socket?.close();
    this.socket = null;
  }

  private async connect(): Promise<void> {
    if (this.socket || this.closing) return;

    this.logger.log(`WS connecting ${this.url}`);
    const socket = this.wsFactory(this.url);
    this.socket = socket;

    socket.onopen = () => {
      this.logger.log("WS open; sending snapshot+subscribe requests");
      this.reconnectAttempt = 0;
      // Request a fresh snapshot per channel, then subscribe for deltas.
      this.safeSend({
        method: "snapshot",
        channels: [...this.channels],
      });
      this.safeSend({
        method: "subscribe",
        channels: [...this.channels],
      });
    };

    socket.onmessage = (ev) => this.handleIncoming(ev.data);

    socket.onerror = (err) => {
      this.logger.warn(`WS error: ${String(err)}`);
    };

    socket.onclose = () => {
      this.logger.warn("WS closed; scheduling reconnect");
      this.socket = null;
      if (!this.closing) this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || this.closing) return;
    const delay = Math.min(
      this.maxReconnectMs,
      this.minReconnectMs * 2 ** this.reconnectAttempt,
    );
    this.reconnectAttempt += 1;
    this.logger.log(`WS reconnect attempt ${this.reconnectAttempt} in ${delay}ms`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connect();
    }, delay);
  }

  private handleIncoming(raw: string | Buffer): void {
    const text = typeof raw === "string" ? raw : raw.toString("utf-8");
    let parsed: { channel?: string; kind?: string; sequence?: number; payload?: unknown };
    try {
      parsed = JSON.parse(text);
    } catch {
      this.logger.warn(`WS non-JSON frame ignored: ${text.slice(0, 120)}`);
      return;
    }

    const channel = parsed.channel;
    if (!channel || typeof parsed.sequence !== "number") return;

    const lastSeen = this.lastSequence.get(channel);
    if (
      parsed.kind === "delta" &&
      lastSeen !== undefined &&
      parsed.sequence > lastSeen + 1
    ) {
      this.emit({
        kind: "gap_detected",
        channel,
        lastSeen,
        nextSeen: parsed.sequence,
      });
    }
    this.lastSequence.set(channel, parsed.sequence);

    if (parsed.kind === "snapshot" && lastSeen !== undefined) {
      this.emit({ kind: "reconciled", channel, resumedAt: parsed.sequence });
    }

    if (parsed.kind === "snapshot" || parsed.kind === "delta") {
      this.emit({
        kind: parsed.kind,
        channel,
        sequence: parsed.sequence,
        payload: parsed.payload,
      });
    }
  }

  private emit(message: WsMessage): void {
    try {
      this.listener?.(message);
    } catch (err) {
      this.logger.warn(`WS listener threw: ${(err as Error).message}`);
    }
  }

  private safeSend(payload: unknown): void {
    if (!this.socket) return;
    try {
      this.socket.send(JSON.stringify(payload));
    } catch (err) {
      this.logger.warn(`WS send failed: ${(err as Error).message}`);
    }
  }
}
