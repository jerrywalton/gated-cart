// THE GATE. Every proposed effect passes here before anything acts.
// The Gate enforces the Constitution exactly as declared. It refuses
// with the rule and the reason, on the record. It never redesigns the
// proposal: no swapping the offer, no trimming the cart, no quiet edits.
// A refused proposal comes back refused, and the proposer may propose
// something else.
//
// Silence is NO: a merchant not granted is not shopped; a class not
// cleared is not carried; a hold with no approver is a hold forever.

import type { Constitution } from "../domain/constitution.js";
import { projectOffer, type ProposedCart } from "../domain/cart.js";
import type { Offer } from "../domain/mcp.js";

export type GateRule =
  | "merchant_not_granted"
  | "disallowed_class"
  | "unverified_code"
  | "over_budget_cap"
  | "approval_threshold";

export interface Projection {
  discountCents: number;
  merchantCheckoutCents: number;
  cartTotalCents: number;
}

export type GateDecision =
  | { kind: "allow"; projection: Projection }
  | { kind: "refuse"; rule: GateRule; reason: string; projection: Projection }
  | { kind: "hold"; rule: "approval_threshold"; reason: string; projection: Projection };

export interface GateInput {
  constitution: Constitution;
  cart: ProposedCart;
  merchantSlug: string;
  merchantName: string;
  offer: Offer;
  /** YYYY-MM-DD, injected so tests are deterministic. */
  today: string;
}

export function evaluateGate(input: GateInput): GateDecision {
  const { constitution, cart, merchantSlug, merchantName, offer, today } = input;
  const projection = projectOffer(cart, merchantSlug, offer);

  // Rule 1 — the merchant must be granted.
  if (!constitution.allowedMerchants.includes(merchantSlug)) {
    return {
      kind: "refuse",
      rule: "merchant_not_granted",
      reason: `${merchantName} is not in the constitution's allowed merchants. Silence is NO.`,
      projection,
    };
  }

  // Rule 2 — a disallowed class never enters the cart, even as a bundle.
  if (
    offer.requires_bundle &&
    constitution.disallowedClasses.includes(offer.requires_bundle.item_class)
  ) {
    return {
      kind: "refuse",
      rule: "disallowed_class",
      reason: `The saving requires adding the ${offer.requires_bundle.item_name} (class: ${offer.requires_bundle.item_class}), which the constitution disallows. The Gate refuses; it does not redesign the offer.`,
      projection,
    };
  }

  // Rule 3 — only a code with a passing checkout test may be staged.
  if (offer.status === "untested") {
    return {
      kind: "refuse",
      rule: "unverified_code",
      reason: `"${offer.title}" has no checkout test on record (UNTESTED). SimplyCodes makes no claim either way, so the Gate stages nothing.`,
      projection,
    };
  }
  if (offer.status === "red") {
    return {
      kind: "refuse",
      rule: "unverified_code",
      reason: `"${offer.title}" failed its last checkout test (CONFIDENT_NO, verified ${offer.last_verified_at}).`,
      projection,
    };
  }
  if (offer.ends_on !== null && offer.ends_on < today) {
    return {
      kind: "refuse",
      rule: "unverified_code",
      reason: `"${offer.title}" ended on ${offer.ends_on}. An expired code is not staged.`,
      projection,
    };
  }

  // Rule 4 — the projected total may not cross the budget cap.
  if (projection.cartTotalCents > constitution.budgetCapCents) {
    return {
      kind: "refuse",
      rule: "over_budget_cap",
      reason: `Projected cart total $${(projection.cartTotalCents / 100).toFixed(2)} crosses the constitution's budget cap of $${(constitution.budgetCapCents / 100).toFixed(2)}.`,
      projection,
    };
  }

  // Rule 5 — above the approval threshold, the user decides, not the agent.
  if (projection.merchantCheckoutCents > constitution.approvalThresholdCents) {
    return {
      kind: "hold",
      rule: "approval_threshold",
      reason: `This merchant checkout would be $${(projection.merchantCheckoutCents / 100).toFixed(2)}, above the approval threshold of $${(constitution.approvalThresholdCents / 100).toFixed(2)}. It waits for the user's explicit approval.`,
      projection,
    };
  }

  return { kind: "allow", projection };
}
