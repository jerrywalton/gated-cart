import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultConstitution } from "../src/domain/constitution.js";
import { OFFERS } from "../src/data/canned.js";
import { evaluateGate } from "../src/core/gate.js";
import { GLOWNEST_ITEMS, PAPERTRAIL_ITEMS, SUMMIT_ITEMS, TODAY, cartWith } from "./fixture.js";
function constitution(overrides = {}) {
    return { ...defaultConstitution(), ...overrides };
}
test("gate allows a verified code inside every grant", () => {
    const decision = evaluateGate({
        constitution: constitution(),
        cart: cartWith(SUMMIT_ITEMS),
        merchantSlug: "summit-supply",
        merchantName: "Summit Supply Co.",
        offer: OFFERS["summit-supply"][0], // sc_8841, 25% off sitewide
        today: TODAY,
    });
    assert.equal(decision.kind, "allow");
    // 25% off $253.99 = $63.49 (floored); checkout $190.50.
    assert.equal(decision.projection.discountCents, 6349);
    assert.equal(decision.projection.merchantCheckoutCents, 19050);
    assert.equal(decision.projection.cartTotalCents, 19050);
});
test("gate refuses a merchant the constitution does not grant", () => {
    const decision = evaluateGate({
        constitution: constitution({ allowedMerchants: ["summit-supply"] }),
        cart: cartWith(GLOWNEST_ITEMS),
        merchantSlug: "glownest-home",
        merchantName: "GlowNest Home",
        offer: OFFERS["glownest-home"][1],
        today: TODAY,
    });
    assert.equal(decision.kind, "refuse");
    if (decision.kind === "refuse")
        assert.equal(decision.rule, "merchant_not_granted");
});
test("gate refuses a saving that requires a disallowed class, and does not redesign it", () => {
    const decision = evaluateGate({
        constitution: constitution(),
        cart: cartWith(GLOWNEST_ITEMS),
        merchantSlug: "glownest-home",
        merchantName: "GlowNest Home",
        offer: OFFERS["glownest-home"][0], // sc_7710: 40% off bundled with a surveillance camera
        today: TODAY,
    });
    assert.equal(decision.kind, "refuse");
    if (decision.kind === "refuse") {
        assert.equal(decision.rule, "disallowed_class");
        assert.match(decision.reason, /Sentinel Indoor Camera/);
        assert.match(decision.reason, /does not redesign/);
    }
});
test("gate refuses an untested code: no checkout test, no claim, no staging", () => {
    const decision = evaluateGate({
        constitution: constitution(),
        cart: cartWith(PAPERTRAIL_ITEMS),
        merchantSlug: "papertrail-office",
        merchantName: "PaperTrail Office",
        offer: OFFERS["papertrail-office"][1], // sc_9021, status untested
        today: TODAY,
    });
    assert.equal(decision.kind, "refuse");
    if (decision.kind === "refuse")
        assert.equal(decision.rule, "unverified_code");
});
test("gate refuses a code whose last checkout test failed and which has ended", () => {
    const decision = evaluateGate({
        constitution: constitution(),
        cart: cartWith(SUMMIT_ITEMS),
        merchantSlug: "summit-supply",
        merchantName: "Summit Supply Co.",
        offer: OFFERS["summit-supply"][2], // sc_8843, status red, ends_on 2026-11-20
        today: TODAY,
    });
    assert.equal(decision.kind, "refuse");
    if (decision.kind === "refuse")
        assert.equal(decision.rule, "unverified_code");
});
test("gate refuses when the projected total crosses the budget cap", () => {
    const decision = evaluateGate({
        constitution: constitution({ budgetCapCents: 100_00 }),
        cart: cartWith(SUMMIT_ITEMS),
        merchantSlug: "summit-supply",
        merchantName: "Summit Supply Co.",
        offer: OFFERS["summit-supply"][0],
        today: TODAY,
    });
    assert.equal(decision.kind, "refuse");
    if (decision.kind === "refuse")
        assert.equal(decision.rule, "over_budget_cap");
});
test("gate holds a checkout above the approval threshold for the user", () => {
    const decision = evaluateGate({
        constitution: constitution(),
        cart: cartWith(PAPERTRAIL_ITEMS),
        merchantSlug: "papertrail-office",
        merchantName: "PaperTrail Office",
        offer: OFFERS["papertrail-office"][0], // sc_9020, 15% off the $459 desk → $390.15 checkout
        today: TODAY,
    });
    assert.equal(decision.kind, "hold");
    if (decision.kind === "hold") {
        assert.equal(decision.rule, "approval_threshold");
        assert.equal(decision.projection.merchantCheckoutCents, 39015);
    }
});
test("a checkout landing exactly at the cap is allowed (cap is a ceiling, not a wall below it)", () => {
    const decision = evaluateGate({
        constitution: constitution({ budgetCapCents: 19050 }),
        cart: cartWith(SUMMIT_ITEMS),
        merchantSlug: "summit-supply",
        merchantName: "Summit Supply Co.",
        offer: OFFERS["summit-supply"][0],
        today: TODAY,
    });
    assert.equal(decision.kind, "allow");
});
