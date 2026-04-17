import { BasketTree, OracleCommoditySpec } from "../domain/types";

// Starter basket: US-only, USD-denominated, covers grains / livestock / energy
// / metals via Yahoo Finance futures plus one FRED macro index. All specs are
// keyed to free endpoints so no paid entitlements are required to prove the
// fetch -> normalize -> store -> aggregate pipeline.
export const STARTER_BASKET_TREE: BasketTree = {
  version: "starter-v1",
  regions: [
    {
      level: "region",
      id: "us",
      label: "United States",
      categories: [
        {
          level: "category",
          id: "grains",
          label: "Grains",
          goods: [
            {
              level: "good",
              id: "corn",
              label: "Corn",
              commodityKey: "US_GRAINS_CORN",
              unit: "kg",
            },
            {
              level: "good",
              id: "wheat",
              label: "Wheat",
              commodityKey: "US_GRAINS_WHEAT",
              unit: "kg",
            },
            {
              level: "good",
              id: "soybean",
              label: "Soybean",
              commodityKey: "US_GRAINS_SOYBEAN",
              unit: "kg",
            },
          ],
        },
        {
          level: "category",
          id: "livestock",
          label: "Livestock",
          goods: [
            {
              level: "good",
              id: "cattle",
              label: "Live Cattle",
              commodityKey: "US_LIVESTOCK_CATTLE",
              unit: "kg",
            },
          ],
        },
        {
          level: "category",
          id: "energy",
          label: "Energy",
          goods: [
            {
              level: "good",
              id: "wti",
              label: "WTI Crude Oil",
              commodityKey: "US_ENERGY_WTI",
              unit: "bbl",
            },
          ],
        },
        {
          level: "category",
          id: "metals",
          label: "Metals",
          goods: [
            {
              level: "good",
              id: "gold",
              label: "Gold",
              commodityKey: "US_METALS_GOLD",
              unit: "g",
            },
            {
              level: "good",
              id: "copper",
              label: "Copper",
              commodityKey: "US_METALS_COPPER",
              unit: "kg",
            },
          ],
        },
        {
          level: "category",
          id: "macro",
          label: "Macro Indices",
          goods: [
            {
              level: "good",
              id: "ppi_all_commodities",
              label: "PPI: All Commodities",
              commodityKey: "US_MACRO_PPI_ALL",
              unit: "index",
            },
          ],
        },
      ],
    },
  ],
};

export const STARTER_BASKET_SPECS: OracleCommoditySpec[] = [
  {
    specId: "us-grains-corn",
    path: { regionId: "us", categoryId: "grains", goodId: "corn" },
    commodityKey: "US_GRAINS_CORN",
    source: {
      providerId: "yahoo",
      sourceType: "exchange",
      venue: "cme",
      symbol: "ZC=F",
      field: "cents_per_bu",
      frequency: "1d",
      currency: "USD",
      timezone: "America/Chicago",
    },
    normalization: {
      outputUnit: "kg",
      transforms: ["scale:0.01", "rename:bu", "unit_convert"],
    },
    aggregationMethod: "last",
  },
  {
    specId: "us-grains-wheat",
    path: { regionId: "us", categoryId: "grains", goodId: "wheat" },
    commodityKey: "US_GRAINS_WHEAT",
    source: {
      providerId: "yahoo",
      sourceType: "exchange",
      venue: "cme",
      symbol: "ZW=F",
      field: "cents_per_bu",
      frequency: "1d",
      currency: "USD",
      timezone: "America/Chicago",
    },
    normalization: {
      outputUnit: "kg",
      transforms: ["scale:0.01", "rename:bu", "unit_convert"],
    },
    aggregationMethod: "last",
  },
  {
    specId: "us-grains-soybean",
    path: { regionId: "us", categoryId: "grains", goodId: "soybean" },
    commodityKey: "US_GRAINS_SOYBEAN",
    source: {
      providerId: "yahoo",
      sourceType: "exchange",
      venue: "cme",
      symbol: "ZS=F",
      field: "cents_per_bu",
      frequency: "1d",
      currency: "USD",
      timezone: "America/Chicago",
    },
    normalization: {
      outputUnit: "kg",
      transforms: ["scale:0.01", "rename:bu", "unit_convert"],
    },
    aggregationMethod: "last",
  },
  {
    specId: "us-livestock-cattle",
    path: { regionId: "us", categoryId: "livestock", goodId: "cattle" },
    commodityKey: "US_LIVESTOCK_CATTLE",
    source: {
      providerId: "yahoo",
      sourceType: "exchange",
      venue: "cme",
      symbol: "LE=F",
      field: "cents_per_lb",
      frequency: "1d",
      currency: "USD",
      timezone: "America/Chicago",
    },
    normalization: {
      outputUnit: "kg",
      transforms: ["scale:0.01", "rename:lb", "unit_convert"],
    },
    aggregationMethod: "last",
  },
  {
    specId: "us-energy-wti",
    path: { regionId: "us", categoryId: "energy", goodId: "wti" },
    commodityKey: "US_ENERGY_WTI",
    source: {
      providerId: "yahoo",
      sourceType: "exchange",
      venue: "nymex",
      symbol: "CL=F",
      field: "usd_per_bbl",
      frequency: "1d",
      currency: "USD",
      timezone: "America/New_York",
    },
    normalization: {
      outputUnit: "bbl",
      transforms: ["identity"],
    },
    aggregationMethod: "last",
  },
  {
    specId: "us-metals-gold",
    path: { regionId: "us", categoryId: "metals", goodId: "gold" },
    commodityKey: "US_METALS_GOLD",
    source: {
      providerId: "yahoo",
      sourceType: "exchange",
      venue: "comex",
      symbol: "GC=F",
      field: "usd_per_oz",
      frequency: "1d",
      currency: "USD",
      timezone: "America/New_York",
    },
    normalization: {
      outputUnit: "g",
      transforms: ["rename:oz", "unit_convert"],
    },
    aggregationMethod: "last",
  },
  {
    specId: "us-metals-copper",
    path: { regionId: "us", categoryId: "metals", goodId: "copper" },
    commodityKey: "US_METALS_COPPER",
    source: {
      providerId: "yahoo",
      sourceType: "exchange",
      venue: "comex",
      symbol: "HG=F",
      field: "cents_per_lb",
      frequency: "1d",
      currency: "USD",
      timezone: "America/New_York",
    },
    normalization: {
      outputUnit: "kg",
      transforms: ["scale:0.01", "rename:lb", "unit_convert"],
    },
    aggregationMethod: "last",
  },
  {
    specId: "us-macro-ppi-all",
    path: { regionId: "us", categoryId: "macro", goodId: "ppi_all_commodities" },
    commodityKey: "US_MACRO_PPI_ALL",
    source: {
      providerId: "fred",
      sourceType: "index",
      venue: "fred",
      symbol: "PPIACO",
      field: "index",
      frequency: "1mo",
      currency: "USD",
      timezone: "America/New_York",
    },
    normalization: {
      outputUnit: "index",
      transforms: ["identity"],
    },
    aggregationMethod: "last",
  },
];
