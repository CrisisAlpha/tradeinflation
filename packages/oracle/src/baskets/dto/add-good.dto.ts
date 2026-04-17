import { IsIn, IsNotEmpty, IsString } from "class-validator";

export class AddGoodDto {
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
