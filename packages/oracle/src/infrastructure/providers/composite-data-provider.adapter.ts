import { Injectable, Logger } from "@nestjs/common";
import { DataProviderPort } from "../../domain/ports/data-provider.port";
import { OracleFetchInstruction, RawPriceResult } from "../../domain/types";
import {
  FredAdapter,
  FRED_PROVIDER_ID,
} from "./sources/fred.adapter";
import {
  StooqAdapter,
  STOOQ_PROVIDER_ID,
} from "./sources/stooq.adapter";
import {
  WorldBankAdapter,
  WORLD_BANK_PROVIDER_ID,
} from "./sources/world-bank.adapter";
import {
  YahooFinanceAdapter,
  YAHOO_PROVIDER_ID,
} from "./sources/yahoo-finance.adapter";

export const STUB_PROVIDER_ID = "stub";

@Injectable()
export class CompositeDataProviderAdapter implements DataProviderPort {
  private readonly logger = new Logger(CompositeDataProviderAdapter.name);
  private readonly registry: Map<string, DataProviderPort>;

  constructor(
    yahoo: YahooFinanceAdapter,
    stooq: StooqAdapter,
    fred: FredAdapter,
    worldBank: WorldBankAdapter,
  ) {
    this.registry = new Map<string, DataProviderPort>([
      [YAHOO_PROVIDER_ID, yahoo],
      [STOOQ_PROVIDER_ID, stooq],
      [FRED_PROVIDER_ID, fred],
      [WORLD_BANK_PROVIDER_ID, worldBank],
      [STUB_PROVIDER_ID, new StubProvider()],
    ]);
  }

  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    const providerId = instruction.source.providerId;
    const adapter = this.registry.get(providerId);

    if (!adapter) {
      throw new Error(
        `No adapter registered for providerId "${providerId}". ` +
          `Known providers: ${[...this.registry.keys()].join(", ")}`,
      );
    }

    this.logger.debug(
      `Dispatching ${instruction.requestKey} to providerId=${providerId}`,
    );
    return adapter.fetch(instruction);
  }

  register(providerId: string, adapter: DataProviderPort): void {
    this.registry.set(providerId, adapter);
  }

  knownProviderIds(): string[] {
    return [...this.registry.keys()];
  }
}

class StubProvider implements DataProviderPort {
  async fetch(instruction: OracleFetchInstruction): Promise<RawPriceResult> {
    return {
      value: 0,
      unit: instruction.source.field,
      currency: instruction.source.currency,
      timestamp: new Date().toISOString(),
      providerGroup: instruction.providerGroup,
    };
  }
}
