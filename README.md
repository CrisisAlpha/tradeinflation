# tradeinflation

Oracle-first basket and commodity orchestration layer aligned to the tradeinflation HIP-4 plan.

## Implemented now

- Git repository initialized.
- Architecture and ADR docs under `docs/architecture`.
- NestJS control-plane focused on the core technical architecture:
  - basket hierarchy registry: `Region -> Category -> Goods`
  - oracle spec registry for commodity-specific source metadata
  - orchestration planner that resolves basket scope into grouped provider requests and downstream aggregation stages

## Run

```bash
npm install
npm run start:dev
```

## API surface

- `POST /baskets/tree`
  - upsert the full basket hierarchy
- `GET /baskets/tree`
  - fetch the current hierarchy
- `GET /baskets/goods?regionId=...&categoryId=...&goodId=...&includeDescendants=true`
  - resolve a basket path to leaf goods
- `POST /oracle/specs`
  - register or update an oracle spec for a fully qualified good
- `GET /oracle/specs`
  - list current oracle specs
- `POST /oracle/plans`
  - build an orchestration plan for a basket scope

## Example flow

```bash
curl -X POST http://localhost:3000/baskets/tree \
  -H "Content-Type: application/json" \
  -d "{\"version\":\"v1\",\"regions\":[{\"level\":\"region\",\"id\":\"china\",\"label\":\"China\",\"categories\":[{\"level\":\"category\",\"id\":\"livestock\",\"label\":\"Livestock\",\"goods\":[{\"level\":\"good\",\"id\":\"pork\",\"label\":\"Pork\",\"commodityKey\":\"CN_LIVESTOCK_PORK\",\"unit\":\"kg\"}]}]}]}"

curl -X POST http://localhost:3000/oracle/specs \
  -H "Content-Type: application/json" \
  -d "{\"specId\":\"cn-pork-main\",\"path\":{\"regionId\":\"china\",\"categoryId\":\"livestock\",\"goodId\":\"pork\"},\"commodityKey\":\"CN_LIVESTOCK_PORK\",\"source\":{\"providerId\":\"primary-feed\",\"sourceType\":\"exchange\",\"venue\":\"dce\",\"symbol\":\"PORK_CONT\",\"field\":\"settlement\",\"frequency\":\"1d\",\"currency\":\"CNY\",\"timezone\":\"Asia/Shanghai\"},\"normalization\":{\"outputUnit\":\"kg\",\"transforms\":[\"identity\"]},\"aggregationMethod\":\"official_settlement\"}"

curl -X POST http://localhost:3000/oracle/plans \
  -H "Content-Type: application/json" \
  -d "{\"regionId\":\"china\",\"categoryId\":\"livestock\",\"includeDescendants\":true}"
```
