// THE STOREFRONT SESSION — the application layer between our shop's
// page and the Gated Cart harness.
//
// The shopper's flow is the storefront's own: browse the shelf, fill
// the cart, type a promo code. The promo check is NOT the storefront's
// own logic — it verifies the code through the DealsPort and then hands
// the cart to the same Harness the demo face uses, so the check passes
// Perceive → Propose → Gate → Act → Record → Repeat and no effect
// reaches the cart except through the Gate. The storefront adds no
// second decision-maker; it is a client of the harness.
//
// The session owns the shopper's proposed cart and shares the run's
// append-only Record. Clearing the cart clears items and staged offers
// — never the Record. The ledger is the day's, not the cart's.
import { cartTotalCents } from "../domain/cart.js";
import { isRefusal } from "../domain/mcp.js";
import { addItem, cartMerchant, removeItem } from "../domain/storefront.js";
import { Harness } from "./harness.js";
export class StorefrontSession {
    deps;
    cart = { items: [], staged: [] };
    constructor(deps) {
        this.deps = deps;
    }
    /** The shopper adds a shelf product to the cart. */
    add(product) {
        this.cart = { items: addItem(this.cart.items, product), staged: this.cart.staged };
    }
    /** The shopper removes one item by name. Staged offers are untouched. */
    remove(name) {
        this.cart = { items: removeItem(this.cart.items, name), staged: this.cart.staged };
    }
    /** Empty the cart — items and staged offers. The Record is NOT cleared. */
    clearCart() {
        this.cart = { items: [], staged: [] };
    }
    /** The live proposed cart (read-only view for rendering). */
    get proposedCart() {
        return this.cart;
    }
    /** Projected total of the cart as it stands, cents. */
    totalCents() {
        return cartTotalCents(this.cart);
    }
    /**
     * The promo check. The shopper's typed code is verified at the cart's
     * merchant through the DealsPort; a code SimplyCodes knows is then
     * proposed to the harness, which runs the Gate against the
     * constitution. A code SimplyCodes has never tested has no offer to
     * gate: the attempt is written to the Record and nothing is staged.
     */
    async checkPromo(code) {
        const merchantSlug = cartMerchant(this.cart.items);
        if (!merchantSlug)
            return { kind: "empty_cart" };
        const verify = await this.deps.deals.verify_promo_code({
            merchant: merchantSlug,
            promo_code: code,
        });
        if (isRefusal(verify)) {
            return { kind: "upstream_refused", reason: verify.reason };
        }
        if (verify.code_ref === null) {
            this.deps.record.append({
                at: (this.deps.now ?? (() => new Date().toISOString()))(),
                state: "perceive",
                kind: "perceived",
                message: `Storefront: the shopper entered a code SimplyCodes has no checkout test for at ${verify.merchant.name} (${verify.verdict}). No offer exists to propose; nothing was staged.`,
            });
            return {
                kind: "unknown_code",
                merchantSlug,
                verdict: verify.verdict,
                message: verify.capsule,
            };
        }
        const harness = new Harness({
            deals: this.deps.deals,
            record: this.deps.record,
            cart: this.cart,
            constitution: this.deps.constitution,
            ...(this.deps.approver ? { approver: this.deps.approver } : {}),
            ...(this.deps.onState ? { onState: this.deps.onState } : {}),
            ...(this.deps.today ? { today: this.deps.today } : {}),
            ...(this.deps.now ? { now: this.deps.now } : {}),
        });
        const outcome = await harness.run({ merchant: merchantSlug, offerRef: verify.code_ref });
        return { kind: "checked", merchantSlug, verdict: verify.verdict, outcome };
    }
}
