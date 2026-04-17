import { Injectable } from "@nestjs/common";
import { OracleSpecRegistryPort } from "../../domain/ports/oracle-spec-registry.port";
import { OracleCommoditySpec, BasketPath } from "../../domain/types";

@Injectable()
export class InMemoryOracleSpecRegistryRepository implements OracleSpecRegistryPort {
  private readonly specs = new Map<string, OracleCommoditySpec>();

  async upsert(spec: OracleCommoditySpec): Promise<void> {
    this.specs.set(this.pathKey(spec.path), spec);
  }

  async list(): Promise<OracleCommoditySpec[]> {
    return [...this.specs.values()];
  }

  async findByPath(path: Required<BasketPath>): Promise<OracleCommoditySpec | null> {
    return this.specs.get(this.pathKey(path)) ?? null;
  }

  private pathKey(path: Required<BasketPath>): string {
    return `${path.regionId}:${path.categoryId}:${path.goodId}`;
  }
}
