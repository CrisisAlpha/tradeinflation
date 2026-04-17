import { IsBoolean, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class BuildOrchestrationPlanDto {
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
}
