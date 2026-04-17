import { Module } from "@nestjs/common";
import { OracleModule } from "@tradeinflation/oracle/nest";
import { Hip3MarketModule } from "@tradeinflation/hip3-market";
import { RecommendationController } from "./recommendation.controller";
import { RecommendationService } from "./recommendation.service";

@Module({
  imports: [OracleModule, Hip3MarketModule],
  controllers: [RecommendationController],
  providers: [RecommendationService],
  exports: [RecommendationService],
})
export class RecommendationModule {}
