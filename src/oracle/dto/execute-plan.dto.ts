import { IsBoolean, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class ExecutePlanDto {
  @IsString()
  @IsNotEmpty()
  regionId!: string;

  @IsString()
  @IsOptional()
  categoryId?: string;

  @IsString()
  @IsOptional()
  goodId?: string;

  @IsBoolean()
  includeDescendants!: boolean;

  @IsString()
  @IsOptional()
  asOf?: string;

  @IsString()
  @IsNotEmpty()
  targetCurrency!: string;
}
