import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { BasketsModule, OracleModule } from "@tradeinflation/oracle/nest";
import { Hip3MarketModule } from "@tradeinflation/hip3-market";
import { RecommendationModule } from "./recommendation/recommendation.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    BasketsModule,
    OracleModule,
    Hip3MarketModule,
    RecommendationModule,
  ],
})
export class AppModule {}
