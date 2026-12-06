// CannedDealsAdapter: the DealsPort implemented over fabricated demo
// data (src/data/canned.ts). This is the ONLY adapter in the skeleton
// pass. On Dec 6 a live adapter implementing the same DealsPort talks to
// https://mcp.axioms.ai/mcp/deals; nothing above this layer changes.
//
// Explorer rules enforced here, in the adapter, the way the real server
// enforces them in the envelope: reveal_url only, never a literal code;
// price always null; upstream offer order preserved.
import { MERCHANTS, OFFERS, VERIFICATIONS, envelopeFor } from "../data/canned.js";
function slugFor(merchant) {
    const needle = merchant.trim().toLowerCase();
    for (const [slug, ref] of Object.entries(MERCHANTS)) {
        if (slug === needle || ref.domain === needle || ref.name.toLowerCase() === needle) {
            return slug;
        }
    }
    return null;
}
function notFound(merchant) {
    return {
        isError: true,
        reason: "merchant_not_found",
        message: `No canned merchant matches "${merchant}". (Live server: merchant_not_found.)`,
    };
}
export class CannedDealsAdapter {
    /** Outcomes reported through this adapter, kept for tests and the demo. */
    reported = [];
    async axioms_resolve_checkout(args) {
        const slug = slugFor(args.merchant);
        if (!slug)
            return notFound(args.merchant);
        if (args.sku) {
            const env = envelopeFor(slug, []);
            return {
                status: "unresolved",
                simplycodes: env,
                checkout_link: null,
                price: null,
                price_status: "A sku alone is not resolved yet (per the published contract).",
            };
        }
        const limit = Math.min(Math.max(args.limit ?? 5, 1), 10);
        const env = envelopeFor(slug, (OFFERS[slug] ?? []).slice(0, limit));
        const first = env.offers[0];
        return {
            status: "ok",
            simplycodes: env,
            checkout_link: first?.reveal_url ?? first?.store_url ?? null,
            price: null, // Always null: no live merchant price source exists.
            price_status: "No live merchant price source exists; price is null by contract.",
        };
    }
    async verify_promo_code(args) {
        const slug = slugFor(args.merchant);
        if (!slug)
            return notFound(args.merchant);
        // On Explorer there are no literal codes to match; the canned adapter
        // matches on code_ref, standing in for the code the shopper brought.
        const offer = (OFFERS[slug] ?? []).find((o) => o.code_ref === args.promo_code.trim());
        const base = envelopeFor(slug, offer ? [offer] : []);
        if (!offer) {
            return {
                ...base,
                verdict: "UNTESTED",
                capsule: `SimplyCodes has no checkout test for that code at ${base.merchant.name}; no claim is made either way.`,
                verified_at: base.meta.verified_at,
                ttl_seconds: "unmeasured",
                code_ref: null,
            };
        }
        const verdict = offer.status === "untested"
            ? "UNTESTED"
            : offer.status === "red"
                ? "CONFIDENT_NO"
                : "VERIFIED_OK";
        return {
            ...base,
            verdict,
            verified_at: offer.last_verified_at,
            ttl_seconds: 86400,
            code_ref: offer.code_ref,
        };
    }
    async get_merchant_codes(args) {
        const slug = slugFor(args.merchant);
        if (!slug)
            return notFound(args.merchant);
        const limit = Math.min(Math.max(args.limit ?? 10, 1), 20);
        return envelopeFor(slug, (OFFERS[slug] ?? []).slice(0, limit));
    }
    async get_merchant_verification(args) {
        const slug = slugFor(args.merchant);
        if (!slug)
            return notFound(args.merchant);
        return VERIFICATIONS[slug];
    }
    async report_code_outcome(args) {
        const slug = slugFor(args.merchant);
        if (!slug)
            return notFound(args.merchant);
        this.reported.push({ merchant: slug, code_ref: args.code_ref, outcome: args.outcome });
        return {
            recorded: true,
            outcome: args.outcome,
            received_at: new Date().toISOString(),
            standing_note: "Canned adapter: outcome stored locally only. Live: reports are the data payment that keeps free access open; they never raise your cap.",
        };
    }
}
