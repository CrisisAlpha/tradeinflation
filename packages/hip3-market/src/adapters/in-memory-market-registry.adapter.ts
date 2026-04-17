import { Injectable } from "@nestjs/common";
import {
  BuilderMarketRecord,
  MarketRegistryPort,
} from "../ports/market-registry.port";

@Injectable()
export class InMemoryMarketRegistry implements MarketRegistryPort {
  private readonly byCommodity = new Map<string, BuilderMarketRecord>();

  async register(record: BuilderMarketRecord): Promise<void> {
    this.byCommodity.set(record.commodityKey, record);
  }

  async findByCommodity(
    commodityKey: string,
  ): Promise<BuilderMarketRecord | null> {
    return this.byCommodity.get(commodityKey) ?? null;
  }

  async list(): Promise<BuilderMarketRecord[]> {
    return [...this.byCommodity.values()];
  }
}
