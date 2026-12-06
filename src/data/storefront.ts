// STOREFRONT CATALOG — our own shop's shelf, fabricated for the demo.
//
// One shelf per merchant the constitution knows. Prices are the shop's
// own (the shopper's prices in harness terms). The Sentinel Indoor
// Camera sits on the GlowNest shelf at the same $89.00 the canned
// bundle offer requires — it is a real product in our shop; what the
// Gate refuses is the OFFER that forces it into the cart as a bundle
// condition, under the constitution's disallowed class.

import type { StorefrontProduct } from "../domain/storefront.js";

export const STOREFRONT_PRODUCTS: StorefrontProduct[] = [
  {
    name: "Ridgeline Boots",
    merchantSlug: "summit-supply",
    itemClass: "footwear",
    priceCents: 18999,
    blurb: "Summit Supply Co. — waterproof trail boots, our best seller.",
  },
  {
    name: "Merino Base Layer",
    merchantSlug: "summit-supply",
    itemClass: "apparel",
    priceCents: 6400,
    blurb: "Summit Supply Co. — merino wool base layer, 250gsm.",
  },
  {
    name: "Smart Thermostat",
    merchantSlug: "glownest-home",
    itemClass: "smart_home",
    priceCents: 12900,
    blurb: "GlowNest Home — learns the house, trims the bill.",
  },
  {
    name: "Sentinel Indoor Camera",
    merchantSlug: "glownest-home",
    itemClass: "surveillance",
    priceCents: 8900,
    blurb: "GlowNest Home — indoor camera. On the shelf; the constitution decides what may be bundled.",
  },
  {
    name: "Standing Desk",
    merchantSlug: "papertrail-office",
    itemClass: "furniture",
    priceCents: 45900,
    blurb: "PaperTrail Office — electric sit-stand desk, 60-inch top.",
  },
];

/** Shelf grouped by merchant slug, shelf order preserved. */
export function shelfByMerchant(): Map<string, StorefrontProduct[]> {
  const shelf = new Map<string, StorefrontProduct[]>();
  for (const p of STOREFRONT_PRODUCTS) {
    const list = shelf.get(p.merchantSlug) ?? [];
    list.push(p);
    shelf.set(p.merchantSlug, list);
  }
  return shelf;
}
