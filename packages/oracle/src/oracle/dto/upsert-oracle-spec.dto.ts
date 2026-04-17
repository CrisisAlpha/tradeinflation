import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsString,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

class OraclePathDto {
  @IsString()
  @IsNotEmpty()
  regionId!: string;

  @IsString()
  @IsNotEmpty()
  categoryId!: string;

  @IsString()
  @IsNotEmpty()
  goodId!: string;
}

class OracleSourceRefDto {
  @IsString()
  @IsNotEmpty()
  providerId!: string;

  @IsString()
  @IsIn(["exchange", "index", "warehouse", "manual"])
  sourceType!: "exchange" | "index" | "warehouse" | "manual";

  @IsString()
  @IsNotEmpty()
  venue!: string;

  @IsString()
  @IsNotEmpty()
  symbol!: string;

  @IsString()
  @IsNotEmpty()
  field!: string;

  @IsString()
  @IsNotEmpty()
  frequency!: string;

  @IsString()
  @IsNotEmpty()
  currency!: string;

  @IsString()
  @IsNotEmpty()
  timezone!: string;
}

class NormalizationRuleDto {
  @IsString()
  @IsNotEmpty()
  outputUnit!: string;

  @IsArray()
  @IsString({ each: true })
  transforms!: string[];
}

export class UpsertOracleSpecDto {
  @IsString()
  @IsNotEmpty()
  specId!: string;

  @ValidateNested()
  @Type(() => OraclePathDto)
  path!: OraclePathDto;

  @IsString()
  @IsNotEmpty()
  commodityKey!: string;

  @ValidateNested()
  @Type(() => OracleSourceRefDto)
  source!: OracleSourceRefDto;

  @ValidateNested()
  @Type(() => NormalizationRuleDto)
  normalization!: NormalizationRuleDto;

  @IsString()
  @IsIn([
    "last",
    "vwap",
    "official_settlement",
    "equal_weight",
    "custom_weight",
  ])
  aggregationMethod!:
    | "last"
    | "vwap"
    | "official_settlement"
    | "equal_weight"
    | "custom_weight";
}
