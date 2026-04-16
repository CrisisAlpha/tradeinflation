import { IsArray, IsNotEmpty, IsNumber, IsString, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

class WeightPathDto {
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

class WeightEntryDto {
  @ValidateNested()
  @Type(() => WeightPathDto)
  path!: WeightPathDto;

  @IsNumber()
  weight!: number;
}

export class SetWeightsDto {
  @IsString()
  @IsNotEmpty()
  categoryKey!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WeightEntryDto)
  weights!: WeightEntryDto[];
}
