import { Injectable } from "@nestjs/common";
import { PriceStorePort } from "../../domain/ports/price-store.port";
import { BasketPath, PriceObservation } from "../../domain/types";

@Injectable()
export class InMemoryPriceStoreRepository implements PriceStorePort {
  private readonly observations: PriceObservation[] = [];

  async append(observation: PriceObservation): Promise<void> {
    this.observations.push(observation);
  }

  async queryLatest(path: Required<BasketPath>): Promise<PriceObservation | null> {
    let latest: PriceObservation | null = null;

    for (const obs of this.observations) {
      if (!this.matchesPath(obs.path, path)) continue;
      if (!latest || obs.observedAt > latest.observedAt) {
        latest = obs;
      }
    }

    return latest;
  }

  async queryRange(
    path: Required<BasketPath>,
    from: string,
    to: string,
  ): Promise<PriceObservation[]> {
    return this.observations
      .filter(
        (obs) =>
          this.matchesPath(obs.path, path) &&
          obs.observedAt >= from &&
          obs.observedAt <= to,
      )
      .sort((a, b) => a.observedAt.localeCompare(b.observedAt));
  }

  private matchesPath(a: Required<BasketPath>, b: Required<BasketPath>): boolean {
    return (
      a.regionId === b.regionId &&
      a.categoryId === b.categoryId &&
      a.goodId === b.goodId
    );
  }
}
