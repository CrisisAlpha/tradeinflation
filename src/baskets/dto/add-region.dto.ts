import { IsArray, IsIn, IsNotEmpty, IsString, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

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
  goods!: [];
}

export class AddRegionDto {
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
