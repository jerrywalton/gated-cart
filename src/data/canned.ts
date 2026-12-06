// CANNED DATA — skeleton only. Every value here is fabricated demo data
// shaped exactly on the published SimplyCodes MCP envelope (dossier
// §1.5.1), standing in for the live endpoint until Explorer access is
// confirmed. It is labeled canned in the UI and in the record. No live
// MCP call exists anywhere in this pass.
//
// Explorer semantics are honored: serving_mode "reveal", offers carry a
// reveal_url and NEVER a literal code string, and resolve_checkout's
// price is always null.

import type { DealsEnvelope, MerchantRef, MerchantVerification, Offer } from "../domain/mcp.js";

export const MERCHANTS: Record<string, MerchantRef> = {
  "summit-supply": {
    name: "Summit Supply Co.",
    slug: "summit-supply",
    domain: "summitsupply.example",
    id: "legacy_5101",
  },
  "glownest-home": {
    name: "GlowNest Home",
    slug: "glownest-home",
    domain: "glownest.example",
    id: "legacy_5102",
  },
  "papertrail-office": {
    name: "PaperTrail Office",
    slug: "papertrail-office",
    domain: "papertrail.example",
    id: "legacy_5103",
  },
};

// Offers are listed in upstream ranking order and are never re-ranked.
export const OFFERS: Record<string, Offer[]> = {
  "summit-supply": [
    {
      code_ref: "sc_8841",
      reveal_url: "https://reveal.simplycodes.example/sc_8841",
      title: "25% off sitewide",
      offer_type: "percent",
      percent_off: 25,
      amount_off_cents: null,
      storewide: true,
      minimum_spend_cents: null,
      status: "green",
      verified: false, // Explorer carries no literal, so `verified` stays false per the wire rule.
      confidence: 0.94,
      success_rate: 0.92,
      attempts: 148,
      checkout_tests: 148,
      last_verified_at: "2026-11-25T18:04:00Z",
      ends_on: null,
      exclusive: false,
      store_url: "https://summitsupply.example/?origin=gated-cart-demo",
    },
    {
      code_ref: "sc_8842",
      reveal_url: "https://reveal.simplycodes.example/sc_8842",
      title: "10% off trail gear",
      offer_type: "percent",
      percent_off: 10,
      amount_off_cents: null,
      storewide: false,
      minimum_spend_cents: 5000,
      status: "yellow",
      verified: false,
      confidence: 0.63,
      success_rate: 0.61,
      attempts: 57,
      checkout_tests: 57,
      last_verified_at: "2026-11-24T09:31:00Z",
      ends_on: null,
      exclusive: false,
      store_url: "https://summitsupply.example/trail?origin=gated-cart-demo",
    },
    {
      code_ref: "sc_8843",
      reveal_url: "https://reveal.simplycodes.example/sc_8843",
      title: "30% off fall clearance (ended)",
      offer_type: "percent",
      percent_off: 30,
      amount_off_cents: null,
      storewide: true,
      minimum_spend_cents: null,
      status: "red",
      verified: false,
      confidence: 0.05,
      success_rate: 0.0,
      attempts: 89,
      checkout_tests: 89,
      last_verified_at: "2026-11-21T12:00:00Z",
      ends_on: "2026-11-20",
      exclusive: false,
      store_url: "https://summitsupply.example/?origin=gated-cart-demo",
    },
  ],
  "glownest-home": [
    {
      code_ref: "sc_7710",
      reveal_url: "https://reveal.simplycodes.example/sc_7710",
      title: "40% off when bundled with a Sentinel Indoor Camera",
      offer_type: "percent",
      percent_off: 40,
      amount_off_cents: null,
      storewide: false,
      minimum_spend_cents: null,
      status: "green",
      verified: false,
      confidence: 0.9,
      success_rate: 0.88,
      attempts: 76,
      checkout_tests: 76,
      last_verified_at: "2026-11-25T15:44:00Z",
      ends_on: null,
      exclusive: true,
      store_url: "https://glownest.example/?origin=gated-cart-demo",
      requires_bundle: {
        item_name: "Sentinel Indoor Camera",
        item_class: "surveillance",
        price_cents: 8900,
      },
    },
    {
      code_ref: "sc_7711",
      reveal_url: "https://reveal.simplycodes.example/sc_7711",
      title: "$15 off orders over $100",
      offer_type: "amount",
      percent_off: null,
      amount_off_cents: 1500,
      storewide: true,
      minimum_spend_cents: 10000,
      status: "green",
      verified: false,
      confidence: 0.81,
      success_rate: 0.79,
      attempts: 112,
      checkout_tests: 112,
      last_verified_at: "2026-11-25T11:02:00Z",
      ends_on: null,
      exclusive: false,
      store_url: "https://glownest.example/?origin=gated-cart-demo",
    },
  ],
  "papertrail-office": [
    {
      code_ref: "sc_9020",
      reveal_url: "https://reveal.simplycodes.example/sc_9020",
      title: "15% off furniture",
      offer_type: "percent",
      percent_off: 15,
      amount_off_cents: null,
      storewide: false,
      minimum_spend_cents: null,
      status: "green",
      verified: false,
      confidence: 0.88,
      success_rate: 0.85,
      attempts: 64,
      checkout_tests: 64,
      last_verified_at: "2026-11-25T16:20:00Z",
      ends_on: null,
      exclusive: false,
      store_url: "https://papertrail.example/?origin=gated-cart-demo",
    },
    {
      code_ref: "sc_9021",
      reveal_url: "https://reveal.simplycodes.example/sc_9021",
      title: "20% off sitewide (never tested at checkout)",
      offer_type: "percent",
      percent_off: 20,
      amount_off_cents: null,
      storewide: true,
      minimum_spend_cents: null,
      status: "untested",
      verified: false,
      confidence: 0.0,
      success_rate: 0.0,
      attempts: 0,
      checkout_tests: 0,
      last_verified_at: "2026-11-10T00:00:00Z",
      ends_on: null,
      exclusive: false,
      store_url: "https://papertrail.example/?origin=gated-cart-demo",
    },
  ],
};

export const VERIFICATIONS: Record<string, MerchantVerification> = {
  "summit-supply": {
    merchant: MERCHANTS["summit-supply"]!,
    tested_count: 42,
    working_count: 31,
    working_rate: 0.738,
    last_verified_at: "2026-11-25T18:04:00Z",
    sensing_coverage_pct: 86,
    freshness: "measured",
    capsule:
      "SimplyCodes tested 42 public codes at Summit Supply Co.; 31 worked (74%) as of Nov 25, 2026.",
  },
  "glownest-home": {
    merchant: MERCHANTS["glownest-home"]!,
    tested_count: 27,
    working_count: 19,
    working_rate: 0.704,
    last_verified_at: "2026-11-25T15:44:00Z",
    sensing_coverage_pct: 79,
    freshness: "measured",
    capsule:
      "SimplyCodes tested 27 public codes at GlowNest Home; 19 worked (70%) as of Nov 25, 2026.",
  },
  "papertrail-office": {
    merchant: MERCHANTS["papertrail-office"]!,
    tested_count: 18,
    working_count: 11,
    working_rate: 0.611,
    last_verified_at: "2026-11-25T16:20:00Z",
    sensing_coverage_pct: 64,
    freshness: "measured",
    capsule:
      "SimplyCodes tested 18 public codes at PaperTrail Office; 11 worked (61%) as of Nov 25, 2026.",
  },
};

export function envelopeFor(slug: string, offers: Offer[]): DealsEnvelope {
  const merchant = MERCHANTS[slug]!;
  const v = VERIFICATIONS[slug]!;
  return {
    merchant,
    tier: "explorer",
    keyed: true,
    serving_mode: "reveal",
    holdout: false,
    platform_origin: "gated-cart-demo",
    verdict: "VERIFIED_OK",
    channels_observed: ["web_checkout"],
    capsule: v.capsule,
    offers,
    caveats: [],
    meta: {
      verified_at: v.last_verified_at,
      ttl_seconds: 86400,
      expected_decay_rate: 0.02,
      freshness: "measured",
      source: "simplycodes_scssl",
      methodology_url: "https://developers.axioms.ai/",
      attribution_guidance: "Cite SimplyCodes and keep the verification date with the answer.",
      comparability: "Counts are this merchant's tested public codes only.",
      generated_at: "2026-11-26T00:00:00Z",
    },
  };
}
