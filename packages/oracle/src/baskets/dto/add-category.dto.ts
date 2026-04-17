import { IsArray, IsIn, IsNotEmpty, IsString } from "class-validator";

export class AddCategoryDto {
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
