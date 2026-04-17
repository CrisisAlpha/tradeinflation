import { BasketPath } from "../types";
import { OracleCommoditySpec } from "../types";

export const ORACLE_SPEC_REGISTRY_PORT = "ORACLE_SPEC_REGISTRY_PORT";

export interface OracleSpecRegistryPort {
  upsert(spec: OracleCommoditySpec): Promise<void>;
  list(): Promise<OracleCommoditySpec[]>;
  findByPath(path: Required<BasketPath>): Promise<OracleCommoditySpec | null>;
}
