import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsString,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

class GoodNodeDto {
  @IsString()
  @IsIn(["good"])
  level!: "good";

  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsString()
  @IsNotEmpty()
  commodityKey!: string;

  @IsString()
  @IsNotEmpty()
  unit!: string;
}

class CategoryNodeDto {
  @IsString()
  @IsIn(["category"])
  level!: "category";

  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GoodNodeDto)
  goods!: GoodNodeDto[];
}

class RegionNodeDto {
  @IsString()
  @IsIn(["region"])
  level!: "region";

  @IsString()
  @IsNotEmpty()
  id!: string;

  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CategoryNodeDto)
  categories!: CategoryNodeDto[];
}

export class UpsertBasketTreeDto {
  @IsString()
  @IsNotEmpty()
  version!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RegionNodeDto)
  regions!: RegionNodeDto[];
}
