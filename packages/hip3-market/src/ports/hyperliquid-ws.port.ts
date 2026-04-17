export const HYPERLIQUID_WS_PORT = "HYPERLIQUID_WS_PORT";

export type WsMessage =
  | { kind: "snapshot"; channel: string; sequence: number; payload: unknown }
  | { kind: "delta"; channel: string; sequence: number; payload: unknown }
  | { kind: "gap_detected"; channel: string; lastSeen: number; nextSeen: number }
  | { kind: "reconciled"; channel: string; resumedAt: number };

export type WsListener = (message: WsMessage) => void;

export interface HyperliquidWsPort {
  // Subscribes to one or more channels. Must deliver a snapshot message first,
  // then deltas. On reconnect, the adapter must redeliver a fresh snapshot and
  // emit a gap_detected / reconciled pair so consumers can replay state.
  subscribe(channels: string[], listener: WsListener): Promise<void>;
  unsubscribe(channels: string[]): Promise<void>;
  close(): Promise<void>;
}
