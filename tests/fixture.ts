import type { ProposedCart, ShopperItem } from "../src/domain/cart.js";

export const TODAY = "2026-11-26";

export function cartWith(items: ShopperItem[]): ProposedCart {
  return { items, staged: [] };
}

export const SUMMIT_ITEMS: ShopperItem[] = [
  { name: "Ridgeline Boots", merchantSlug: "summit-supply", itemClass: "footwear", priceCents: 18999 },
  { name: "Merino Base Layer", merchantSlug: "summit-supply", itemClass: "apparel", priceCents: 6400 },
];

export const GLOWNEST_ITEMS: ShopperItem[] = [
  { name: "Smart Thermostat", merchantSlug: "glownest-home", itemClass: "smart_home", priceCents: 12900 },
];

export const PAPERTRAIL_ITEMS: ShopperItem[] = [
  { name: "Standing Desk", merchantSlug: "papertrail-office", itemClass: "furniture", priceCents: 45900 },
];
