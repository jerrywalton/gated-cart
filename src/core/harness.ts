// THE HARNESS. The PPGARR loop is the spine, not a layer: every run
// passes Perceive → Propose → Gate → Act → Record → Repeat, in order,
// and no effect reaches the cart except through Act, which only runs
// on a Gate allow (or a hold the user explicitly approved).
//
// The model proposes. The harness decides and disposes. The agent
// inside this harness is replaceable; the harness is not.

import type { Constitution } from "../domain/constitution.js";
import type { ProposedCart } from "../domain/cart.js";
import { isRefusal, type Offer } from "../domain/mcp.js";
import type { DealsPort } from "../ports/dealsPort.js";
import { evaluateGate, type GateDecision } from "./gate.js";
import { RunRecord, type RecordEntry, type RecordKind } from "./record.js";

type RecordState = RecordEntry["state"];

export type PpgarrState = "perceive" | "propose" | "gate" | "act" | "record" | "repeat";

export interface HoldRequest {
  merchantSlug: string;
  offer: Offer;
  reason: string;
}

export interface HarnessDeps {
  deals: DealsPort;
  record: RunRecord;
  cart: ProposedCart;
  /** Read fresh each run: the user may edit the constitution between runs. */
  constitution: () => Constitution;
  /**
   * Called when the Gate holds. Resolve true = the user approved.
   * Default (no approver wired): false. Silence is NO.
   */
  approver?: (hold: HoldRequest) => Promise<boolean>;
  /**
   * Fired as each state becomes active, awaited before the state runs —
   * this is the step-through hook the engine visual drives.
   */
  onState?: (state: PpgarrState, detail: string) => void | Promise<void>;
  /** YYYY-MM-DD supplier, injectable for tests. */
  today?: () => string;
  now?: () => string;
}

export interface RunRequest {
  merchant: string;
  /** code_ref of a specific offer to propose. Default: first in upstream order. */
  offerRef?: string;
}

export type RunOutcome =
  | { status: "staged"; offer: Offer; decision: GateDecision }
  | { status: "refused"; decision: GateDecision }
  | { status: "held_declined"; decision: GateDecision }
  | { status: "upstream_refused"; reason: string }
  | { status: "no_offer"; merchant: string };

export class Harness {
  constructor(private readonly deps: HarnessDeps) {}

  private async enter(state: PpgarrState, detail: string): Promise<void> {
    if (this.deps.onState) await this.deps.onState(state, detail);
  }

  private stamp(state: RecordState, kind: RecordKind, message: string): void {
    this.deps.record.append({
      at: (this.deps.now ?? (() => new Date().toISOString()))(),
      state,
      kind,
      message,
    });
  }

  async run(req: RunRequest): Promise<RunOutcome> {
    const { deals, cart } = this.deps;
    const today = (this.deps.today ?? (() => new Date().toISOString().slice(0, 10)))();

    // ---- PERCEIVE ------------------------------------------------------
    await this.enter("perceive", `Asking SimplyCodes about ${req.merchant}`);
    const codes = await deals.get_merchant_codes({ merchant: req.merchant });
    if (isRefusal(codes)) {
      this.stamp("perceive", "refused_upstream", `SimplyCodes refused: ${codes.reason} — ${codes.message}`);
      await this.enter("record", "Refusal recorded");
      await this.enter("repeat", "Run ended on an upstream refusal");
      return { status: "upstream_refused", reason: codes.reason };
    }
    const verification = await deals.get_merchant_verification({ merchant: req.merchant });
    const slug = codes.merchant.slug;
    const capsule = isRefusal(verification) ? codes.capsule : verification.capsule;
    this.stamp(
      "perceive",
      "perceived",
      `${codes.merchant.name}: ${codes.offers.length} offer(s) in upstream order. ${capsule} (MCP price: null — no live price source.)`,
    );

    const offer = req.offerRef
      ? codes.offers.find((o) => o.code_ref === req.offerRef)
      : codes.offers[0];
    if (!offer) {
      this.stamp("propose", "proposed", `No offer to propose at ${codes.merchant.name}.`);
      await this.enter("record", "Empty proposal recorded");
      await this.enter("repeat", "Run ended with no offer");
      return { status: "no_offer", merchant: slug };
    }

    // ---- PROPOSE -------------------------------------------------------
    await this.enter("propose", `Proposing "${offer.title}" at ${codes.merchant.name}`);
    this.stamp(
      "propose",
      "proposed",
      `Propose: stage "${offer.title}" (${offer.code_ref}) at ${codes.merchant.name}. Success rate ${(offer.success_rate * 100).toFixed(0)}%, last verified ${offer.last_verified_at}. Reveal-only on Explorer: the shopper gets the reveal link, never a code string from us.`,
    );

    // ---- GATE ----------------------------------------------------------
    await this.enter("gate", `Gate checking "${offer.title}" against the constitution`);
    const decision = evaluateGate({
      constitution: this.deps.constitution(),
      cart,
      merchantSlug: slug,
      merchantName: codes.merchant.name,
      offer,
      today,
    });
    if (decision.kind === "refuse") {
      this.stamp("gate", "gate_refuse", `REFUSED (${decision.rule}): ${decision.reason}`);
      await this.enter("record", "Refusal recorded with its rule");
      await this.enter("repeat", "Run ended at the Gate");
      return { status: "refused", decision };
    }
    if (decision.kind === "hold") {
      this.stamp("gate", "gate_hold", `HELD (${decision.rule}): ${decision.reason}`);
      const approved = this.deps.approver
        ? await this.deps.approver({ merchantSlug: slug, offer, reason: decision.reason })
        : false;
      if (!approved) {
        this.stamp("gate", "approval_declined", "No approval given. Silence is NO; nothing was staged.");
        await this.enter("record", "Declined hold recorded");
        await this.enter("repeat", "Run ended on a declined hold");
        return { status: "held_declined", decision };
      }
      this.stamp("gate", "approval_granted", "The user approved this purchase explicitly. Proceeding.");
    } else {
      this.stamp(
        "gate",
        "gate_allow",
        `ALLOWED. Projected cart total $${(decision.projection.cartTotalCents / 100).toFixed(2)}; this checkout $${(decision.projection.merchantCheckoutCents / 100).toFixed(2)}; saving $${(decision.projection.discountCents / 100).toFixed(2)}.`,
      );
    }

    // ---- ACT -----------------------------------------------------------
    await this.enter("act", `Staging "${offer.title}" beside the cart`);
    cart.staged.push({
      merchantSlug: slug,
      offer,
      discountCents: decision.projection.discountCents,
      bundleItem: offer.requires_bundle
        ? {
            name: offer.requires_bundle.item_name,
            itemClass: offer.requires_bundle.item_class,
            priceCents: offer.requires_bundle.price_cents,
          }
        : null,
    });
    this.stamp(
      "act",
      "acted",
      `Staged beside the cart (the merchant's cart itself was never touched). Reveal link for the shopper: ${offer.reveal_url ?? offer.store_url}`,
    );

    // The data payment: report the outcome back to SimplyCodes. In this
    // canned pass the "worked" outcome is the demo's simulated checkout
    // confirmation, and the record says so.
    const report = await deals.report_code_outcome({
      merchant: slug,
      code_ref: offer.code_ref,
      outcome: "worked",
      discount_value_cents: decision.projection.discountCents,
      notes: "Skeleton pass: simulated checkout confirmation on canned data.",
    });
    if (!isRefusal(report)) {
      this.stamp("act", "reported", `Outcome reported to SimplyCodes (${offer.code_ref}: worked). Reports keep free access open; they never raise the cap.`);
    }

    // ---- RECORD + REPEAT -------------------------------------------------
    await this.enter("record", "Run written to the append-only record");
    this.stamp(
      "record",
      "run_summary",
      `Run complete at ${codes.merchant.name}: "${offer.title}" staged. Record holds every step, in order, unedited.`,
    );
    await this.enter("repeat", "Ready for the next request");
    return { status: "staged", offer, decision };
  }
}
