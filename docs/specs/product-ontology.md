# product-ontology

## Purpose
Define SKU-to-commodity decomposition for recommendation generation.

## v1 Rules
- Only include commodity legs with active listed futures/options proxies.
- Store region-specific substitution mappings (e.g., dairy proxy differences).
- Emit confidence tier: `high`, `medium`, `low`.

## Data Shape
- `sku_id`
- `region`
- `component_legs[]`:
  - `leg_id`
  - `weight`
  - `confidence`
  - `notes`

