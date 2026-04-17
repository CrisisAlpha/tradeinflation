import { Injectable, Logger } from "@nestjs/common";
import {
  HyperliquidWsPort,
  WsListener,
} from "../ports/hyperliquid-ws.port";

// NoopHyperliquidWsAdapter: does not connect to anything. Exists so the module
// composes cleanly in v1 before the real reconnect adapter lands. Calls to
// subscribe() accept channels and silently no-op.
@Injectable()
export class NoopHyperliquidWsAdapter implements HyperliquidWsPort {
  private readonly logger = new Logger(NoopHyperliquidWsAdapter.name);
  private readonly subscribed = new Set<string>();

  async subscribe(channels: string[], _listener: WsListener): Promise<void> {
    for (const channel of channels) this.subscribed.add(channel);
    this.logger.log(`NOOP ws subscribe channels=[${channels.join(",")}]`);
  }

  async unsubscribe(channels: string[]): Promise<void> {
    for (const channel of channels) this.subscribed.delete(channel);
    this.logger.log(`NOOP ws unsubscribe channels=[${channels.join(",")}]`);
  }

  async close(): Promise<void> {
    this.subscribed.clear();
    this.logger.log("NOOP ws close");
  }

  activeChannels(): string[] {
    return [...this.subscribed];
  }
}
