import { Module } from "@nestjs/common";
import { BasketsModule } from "./baskets/baskets.module";
import { OracleModule } from "./oracle/oracle.module";

@Module({
  imports: [BasketsModule, OracleModule],
})
export class AppModule {}
