import { Injectable, Logger } from "@nestjs/common";
import {
  StreamingDataCallback,
  StreamingProviderPort,
} from "../../domain/ports/data-provider.port";
import { OracleFetchInstruction } from "../../domain/types";

@Injectable()
export class WsDataProviderAdapter implements StreamingProviderPort {
  private readonly logger = new Logger(WsDataProviderAdapter.name);
  private active = false;

  subscribe(
    instructions: OracleFetchInstruction[],
    _onData: StreamingDataCallback,
  ): void {
    this.active = true;
    this.logger.log(
      `WS stub: subscribed to ${instructions.length} symbols. ` +
        "Wire a real WebSocket client here to begin receiving live data.",
    );
  }

  unsubscribe(): void {
    this.active = false;
    this.logger.log("WS stub: unsubscribed.");
  }

  isActive(): boolean {
    return this.active;
  }
}
