// Domain types mirroring the SimplyCodes MCP contract as mapped in
// DOSSIER-AXIOMS-SIMPLYCODES-MCP.md §1.5. Names, enum values, and field
// names follow the published tools.json catalog. This file is pure types:
// no I/O, no behavior.

export type Tier =
  | "unauthenticated"
  | "explorer"
  | "builder"
  | "pro"
  | "scale"
  | "enterprise";

export type ServingMode = "literal" | "reveal";

export type Verdict = "VERIFIED_OK" | "CONFIDENT_NO" | "UNTESTED" | "WITHHELD";

export type OfferStatus = "green" | "yellow" | "red" | "untested";

export interface MerchantRef {
  name: string;
  slug: string;
  domain: string | null;
  id: string | null;
}

export interface Offer {
  /** Stable id of the offer. Present on every tier. */
  code_ref: string;
  /** Literal code string. Paid tiers ONLY — never present on Explorer. */
  code?: string;
  /** Free-tier reveal link. Relay unchanged so attribution survives. */
  reveal_url?: string;
  title: string;
  offer_type: string;
  percent_off: number | null;
  amount_off_cents: number | null;
  storewide: boolean;
  minimum_spend_cents: number | null;
  status: OfferStatus;
  /** True only when the last checkout test succeeded AND a literal exists. */
  verified: boolean;
  confidence: number;
  success_rate: number;
  attempts: number;
  checkout_tests: number;
  last_verified_at: string;
  ends_on: string | null;
  exclusive: boolean;
  store_url: string;
  /**
   * Skeleton extension (not an MCP field): some offers only work when a
   * bundled item is added to the cart. The real MCP surfaces bundle terms
   * in offer text; the canned adapter makes the bundle explicit so the
   * Gate can rule on the bundled item's class.
   */
  requires_bundle?: BundleRequirement;
}

export interface BundleRequirement {
  item_name: string;
  item_class: string;
  price_cents: number;
}

export interface ProvenanceMeta {
  verified_at: string;
  ttl_seconds: number | "unmeasured";
  expected_decay_rate: number | null;
  freshness: "measured" | "unmeasured" | "stale";
  source: "simplycodes_scssl";
  methodology_url: string;
  attribution_guidance: string;
  comparability: string;
  generated_at: string;
}

/** The shared result envelope every serving deals tool returns (§1.5.1). */
export interface DealsEnvelope {
  merchant: MerchantRef;
  tier: Tier;
  keyed: boolean;
  serving_mode: ServingMode;
  holdout: boolean;
  platform_origin: string;
  verdict: Verdict;
  channels_observed: string[];
  capsule: string;
  /** In upstream ranking order. Empty array, never omitted. Never re-rank. */
  offers: Offer[];
  caveats: string[];
  meta: ProvenanceMeta;
}

export interface MerchantVerification {
  merchant: MerchantRef;
  tested_count: number;
  working_count: number;
  /** Working share over the codes SimplyCodes tested — NOT a redemption rate. */
  working_rate: number;
  last_verified_at: string;
  sensing_coverage_pct: number;
  freshness: "measured" | "unmeasured" | "stale";
  capsule: string;
}

export interface ResolveCheckoutResult {
  status: "ok" | "refused" | "unresolved";
  simplycodes: DealsEnvelope;
  /** First offer's reveal_url or store link, copied verbatim. */
  checkout_link: string | null;
  /** Always null: no live merchant price source exists. */
  price: null;
  price_status: string;
}

export type OutcomeKind = "worked" | "failed" | "expired" | "not_applicable";
export type OutcomeIssue =
  | "expired"
  | "minimum_not_met"
  | "excluded_items"
  | "invalid"
  | "other";

export interface ReportOutcomeResult {
  recorded: true;
  outcome: OutcomeKind;
  received_at: string;
  standing_note: string;
}

/** Machine-readable refusal reasons published by the server (§1.5.2). */
export type RefusalReason =
  | "keyed_only"
  | "rate_capped"
  | "rate_limited"
  | "principal_suspended"
  | "retrieval_failure"
  | "merchant_not_found"
  | "store_failure"
  | "duplicate_outcome"
  | "access_pending"
  | "access_denied"
  | "insufficient_scope"
  | "tool_moved";

export interface ToolRefusal {
  isError: true;
  reason: RefusalReason;
  message: string;
  target_endpoint?: string;
}

export type ToolResult<T> = T | ToolRefusal;

export function isRefusal<T>(r: ToolResult<T>): r is ToolRefusal {
  return typeof r === "object" && r !== null && "isError" in r && r.isError === true;
}
