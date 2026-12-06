// The storefront shelf: OUR shop's own products, in domain terms.
//
// The storefront is our own product (Jerry's ruling, Dec 2, 2026): the
// shopper browses our shelf, fills our cart, and enters a promo code —
// and the promo check runs through the same Gated Cart harness as
// everything else. A shelf product IS a shopper item plus shelf copy:
// the name, merchant, class, and price are exactly what lands in the
// proposed cart when the shopper adds it. Prices are ours (this is our
// shop); the deals MCP still serves none.
//
// Pure data and pure functions only — no I/O in this layer.

import type { ShopperItem } from "./cart.js";

export interface StorefrontProduct extends ShopperItem {
  /** Shelf copy shown under the product name. */
  blurb: string;
}

/** Add one product to a shopper's item list. Returns a new list. */
export function addItem(items: readonly ShopperItem[], product: ShopperItem): ShopperItem[] {
  return [...items, { ...product }];
}

/** Remove the first item with this name. Returns a new list. */
export function removeItem(items: readonly ShopperItem[], name: string): ShopperItem[] {
  const idx = items.findIndex((i) => i.name === name);
  if (idx < 0) return [...items];
  return [...items.slice(0, idx), ...items.slice(idx + 1)];
}

/** The merchant a promo check runs against: the cart's first item's. */
export function cartMerchant(items: readonly ShopperItem[]): string | null {
  return items.length > 0 ? items[0]!.merchantSlug : null;
}
