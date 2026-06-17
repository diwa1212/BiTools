import type { DimensionDef } from "./types";

/** Org dimensions shared by Production / Quality (plant → shop → unit). */
export const orgDimensions: DimensionDef[] = [
  {
    id: "org.shop",
    label: "Shop",
    factColumn: "shop_id",
    dim: { table: "dim_org_unit", key: "id", labelColumn: "label" },
    synonyms: ["department", "area", "mill group"],
  },
  {
    id: "org.unit",
    label: "Unit",
    factColumn: "unit_id",
    dim: { table: "dim_org_unit", key: "id", labelColumn: "label" },
    parent: "org.shop",
    synonyms: ["mill", "furnace", "line", "plant unit"],
  },
];
