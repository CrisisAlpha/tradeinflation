import { Module } from "@nestjs/common";
import { BASKET_REGISTRY_PORT } from "../domain/ports/basket-registry.port";
import { InMemoryBasketRegistryRepository } from "../infrastructure/registry/in-memory-basket-registry.repository";
import { BasketsController } from "./baskets.controller";
import { BasketsService } from "./baskets.service";

@Module({
  controllers: [BasketsController],
  providers: [
    BasketsService,
    InMemoryBasketRegistryRepository,
    {
      provide: BASKET_REGISTRY_PORT,
      useExisting: InMemoryBasketRegistryRepository,
    },
  ],
  exports: [BasketsService, BASKET_REGISTRY_PORT],
})
export class BasketsModule {}
