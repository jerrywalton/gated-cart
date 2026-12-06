// Robot catalog domain types (v2, Dec 5, 2026 — additive; nothing in v1
// changes). The robot storefront's shelf is the Robot Database: the
// Universal Humanoid Record (UHR/0.1) worked examples in
// ~/workspace/your_files/robot-terminator/examples/, plus the Nov 2,
// 2026 Humanoid Robot Landscape Catalog of record. Expanded the same
// night (Jerry: "pick robots that have images, grab 12") to the twelve
// robots the Robot Database has photos of — the photo set decides the
// shelf; the catalog and UHR records decide everything printed on a
// card. Not all twelve are humanoids: the catalog is a robot catalog,
// and the quadrupeds and the arm platform are carded as what they are.
//
// Discipline carried over from the UHR, unchanged:
// - Every spec is an evidence triple: { value, status, source }, with
//   status claimed | demonstrated | shipped. Nothing is stated without
//   its source; a spec the record does not hold is simply absent here —
//   never filled in.
// - Price is a dated observation with a basis, never a bare number.
//   A model with no published price carries NO amount: it is
//   price-on-request and inquiry-only, and never enters cart math.
//
// Pure types and pure functions only — no I/O in this layer.

import type { ShopperItem } from "./cart.js";

export type EvidenceStatus = "claimed" | "demonstrated" | "shipped";

export interface SpecTriple {
  label: string;
  value: string;
  status: EvidenceStatus;
  source: string;
}

/** One dated price observation, exactly as the record holds it. */
export interface RobotPriceObservation {
  /** Cents, or null when the record holds no amount (targets, guesses, talk). */
  amountCents: number | null;
  /** e.g. "list", "early access purchase", "subscription", "none published". */
  basis: string;
  period: "once" | "month" | null;
  note: string;
  source: string;
  checkedDate: string;
}

export interface RobotProduct {
  /** Stable slug, UHR-style (maker-model). */
  slug: string;
  makerName: string;
  /** The maker is the merchant: this slug keys the DealsPort adapter. */
  makerSlug: string;
  makerHq: string;
  modelName: string;
  generation: string | null;
  category: string[];
  locomotion: string;
  /** Lifecycle as the record states it: shipping | prototype | preorder. */
  lifecycle: string;
  lifecycleNote: string;
  targetMarkets: string[];
  /** Every price observation the record holds, in record order. */
  priceObservations: RobotPriceObservation[];
  /**
   * The shelf price the cart may use, or null for price-on-request.
   * When non-null it is one of priceObservations, chosen as the
   * purchase/list observation.
   */
  shelfPrice: { amountCents: number; basis: string } | null;
  /** Why there is no shelf price, when shelfPrice is null. */
  priceOnRequestNote: string | null;
  specs: SpecTriple[];
  notes: string[];
  /** Cart item class for a purchasable robot. */
  itemClass: string;
  /**
   * Card photo, page-relative (e.g. "./assets/robots/g1.jpg"). The
   * twelve photos are the Robot Database's own locally owned copies
   * (ts-spaces/robot-database/assets/), copied into app/assets/robots/.
   * The photo always pictures the model this card names — where the
   * photo set and the UHR examples disagreed (Figure), the card follows
   * the photo: Figure 02, not 03.
   */
  image: string;
}

/** A purchasable robot as a cart item; null when price-on-request. */
export function robotToShopperItem(robot: RobotProduct): ShopperItem | null {
  if (!robot.shelfPrice) return null;
  return {
    name: `${robot.makerName} ${robot.modelName}`,
    merchantSlug: robot.makerSlug,
    itemClass: robot.itemClass,
    priceCents: robot.shelfPrice.amountCents,
  };
}
