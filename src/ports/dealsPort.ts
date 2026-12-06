// The DealsPort: the SimplyCodes Verified Deals tool surface, as a port
// in the CLEAN sense. The harness depends on this interface only. The
// canned adapter implements it today; the live MCP client (Streamable
// HTTP, https://mcp.axioms.ai/mcp/deals, scope promo_codes) implements
// the same interface on Dec 6 without the harness changing.
//
// Method names are the tool names, verbatim.

import type {
  DealsEnvelope,
  MerchantVerification,
  OutcomeIssue,
  OutcomeKind,
  ReportOutcomeResult,
  ResolveCheckoutResult,
  ToolResult,
  Verdict,
} from "../domain/mcp.js";

export interface VerifyPromoResult extends DealsEnvelope {
  verdict: Verdict;
  verified_at: string;
  ttl_seconds: number | "unmeasured";
  /** Stable id of the matched offer, or null when not in the catalogue. */
  code_ref: string | null;
}

export interface DealsPort {
  /** Hand a shopper's merchant question to SimplyCodes; get its verified answer plus a checkout link. */
  axioms_resolve_checkout(args: {
    merchant: string;
    limit?: number;
    sku?: string;
  }): Promise<ToolResult<ResolveCheckoutResult>>;

  /** Check whether one promo code works at a merchant right now; get the dated verdict. */
  verify_promo_code(args: {
    merchant: string;
    promo_code: string;
  }): Promise<ToolResult<VerifyPromoResult>>;

  /** Get the codes SimplyCodes has verified at one merchant, ranked by success rate. Keep the order. */
  get_merchant_codes(args: {
    merchant: string;
    limit?: number;
  }): Promise<ToolResult<DealsEnvelope>>;

  /** Get one merchant's verification record, without any codes. */
  get_merchant_verification(args: {
    merchant: string;
  }): Promise<ToolResult<MerchantVerification>>;

  /** Report what happened when a shopper used a served code. The only write tool. */
  report_code_outcome(args: {
    merchant: string;
    code_ref: string;
    outcome: OutcomeKind;
    issue?: OutcomeIssue;
    order_value_cents?: number;
    discount_value_cents?: number;
    notes?: string;
  }): Promise<ToolResult<ReportOutcomeResult>>;
}
