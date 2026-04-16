import { OracleFetchInstruction, RawPriceResult } from "../types";

export const DATA_PROVIDER_PORT = "DATA_PROVIDER_PORT";

export interface DataProviderPort {
  fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult>;
}

export const STREAMING_PROVIDER_PORT = "STREAMING_PROVIDER_PORT";

export type StreamingDataCallback = (
  instruction: OracleFetchInstruction,
  result: RawPriceResult,
) => void;

export interface StreamingProviderPort {
  subscribe(
    instructions: OracleFetchInstruction[],
    onData: StreamingDataCallback,
  ): void;
  unsubscribe(): void;
}
