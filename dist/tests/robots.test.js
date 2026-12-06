import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { RobotDealsAdapter } from "../src/adapters/robotDeals.js";
import { robotToShopperItem } from "../src/domain/robots.js";
import { ROBOT_OFFERS, ROBOT_PRODUCTS, robotConstitution } from "../src/data/robots.js";
import { StorefrontSession } from "../src/core/storefrontSession.js";
import { RunRecord } from "../src/core/record.js";
import { TODAY } from "./fixture.js";
function robot(slug) {
    const r = ROBOT_PRODUCTS.find((x) => x.slug === slug);
    assert.ok(r, `catalog carries ${slug}`);
    return r;
}
function item(slug) {
    const it = robotToShopperItem(robot(slug));
    assert.ok(it, `${slug} is purchasable`);
    return it;
}
function makeSession() {
    const record = new RunRecord();
    const session = new StorefrontSession({
        deals: new RobotDealsAdapter(),
        record,
        constitution: () => robotConstitution(),
        today: () => TODAY,
        now: () => "2026-12-05T12:00:00Z",
    });
    return { record, session };
}
test("robot catalog: twelve robots, unique slugs, makers as merchants", () => {
    assert.equal(ROBOT_PRODUCTS.length, 12);
    assert.equal(new Set(ROBOT_PRODUCTS.map((r) => r.slug)).size, 12);
    for (const r of ROBOT_PRODUCTS) {
        assert.ok(r.makerSlug.length > 0);
        assert.ok(r.specs.every((s) => s.source.length > 0 && s.value.length > 0));
    }
});
test("robot catalog: every robot carries a photo, and the file is in the app tree", () => {
    // dist/tests/robots.test.js → the app root is two levels up.
    const appRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
    const seen = new Set();
    for (const r of ROBOT_PRODUCTS) {
        assert.ok(r.image.startsWith("./assets/robots/"), `${r.slug} image lives under assets/robots/`);
        assert.ok(!seen.has(r.image), `${r.slug} has its own photo`);
        seen.add(r.image);
        const file = join(appRoot, r.image.replace(/^\.\//, ""));
        assert.ok(existsSync(file), `${r.slug} photo exists in the app tree: ${r.image}`);
    }
    assert.equal(seen.size, 12);
});
test("robot catalog: the Figure card is the 02 the photo shows, not the UHR's 03", () => {
    const fig = robot("figure-02");
    assert.equal(fig.modelName, "Figure 02");
    assert.equal(fig.image, "./assets/robots/figure02.jpg");
    assert.equal(fig.lifecycle, "retired");
    assert.equal(fig.shelfPrice, null);
    assert.ok(!ROBOT_PRODUCTS.some((r) => r.slug === "figure-03"), "no Figure 03 card under a Figure 02 photo");
});
test("robot catalog: the six additions are price-on-request and never enter cart math", () => {
    for (const slug of [
        "apptronik-apollo",
        "boston-dynamics-spot",
        "boston-dynamics-stretch",
        "engineered-arts-ameca",
        "softbank-pepper",
        "anybotics-anymal",
    ]) {
        const r = robot(slug);
        assert.equal(r.shelfPrice, null, `${slug} is price-on-request`);
        assert.equal(robotToShopperItem(r), null, `${slug} never enters cart math`);
    }
    // Ameca's $500K figure is a 2-unit installed placement — an
    // observation on the card, never a shelf price.
    const ameca = robot("engineered-arts-ameca");
    assert.equal(ameca.priceObservations[0]?.amountCents, 500000_00);
    assert.match(ameca.priceObservations[0]?.basis ?? "", /installed placement/);
});
test("robot catalog: every price is an observation with basis, source, checked date", () => {
    for (const r of ROBOT_PRODUCTS) {
        assert.ok(r.priceObservations.length >= 1, `${r.slug} carries at least one observation`);
        for (const o of r.priceObservations) {
            assert.ok(o.basis.length > 0 && o.source.length > 0 && o.checkedDate.length > 0);
        }
        if (r.shelfPrice) {
            const match = r.priceObservations.find((o) => o.amountCents === r.shelfPrice.amountCents && o.basis === r.shelfPrice.basis);
            assert.ok(match, `${r.slug} shelf price is one of its recorded observations`);
        }
        else {
            assert.ok(r.priceOnRequestNote, `${r.slug} states why it is price-on-request`);
            assert.equal(robotToShopperItem(r), null, `${r.slug} never enters cart math`);
        }
    }
});
test("robot catalog: the sourced prices are the record's prices", () => {
    assert.equal(robot("unitree-g1").shelfPrice?.amountCents, 13500_00); // Unitree own store
    assert.equal(robot("onex-neo").shelfPrice?.amountCents, 20000_00); // 1X order page, VERIFIED
    assert.equal(robot("agility-digit").shelfPrice?.amountCents, 200000_00); // SEC S-4 list
    const digitSub = robot("agility-digit").priceObservations.find((o) => o.basis === "subscription");
    assert.equal(digitSub?.amountCents, 8500_00);
    // Excluded by the record itself: Optimus target, Atlas guesses, Figure lease talk.
    for (const slug of ["figure-02", "boston-dynamics-atlas", "tesla-optimus"]) {
        assert.equal(robot(slug).shelfPrice, null, `${slug} is price-on-request`);
    }
});
test("robot constitution defaults: $200,000 cap, $25,000 threshold, surveillance disallowed", () => {
    const c = robotConstitution();
    assert.equal(c.budgetCapCents, 200000_00);
    assert.equal(c.approvalThresholdCents, 25000_00);
    assert.deepEqual(c.disallowedClasses, ["surveillance"]);
    // Ten makers across the twelve robots (Boston Dynamics carries three).
    assert.equal(c.allowedMerchants.length, 10);
});
test("Beat 1 on the robot page: G1 with the verified 10% code, $13,500 → $12,150", async () => {
    const { record, session } = makeSession();
    session.add(item("unitree-g1"));
    assert.equal(session.totalCents(), 13500_00);
    const result = await session.checkPromo("rb_1001");
    assert.equal(result.kind, "checked");
    if (result.kind !== "checked")
        return;
    assert.equal(result.verdict, "VERIFIED_OK");
    assert.equal(result.outcome.status, "staged");
    assert.equal(session.totalCents(), 12150_00);
    assert.equal(session.proposedCart.staged.length, 1);
    assert.ok(record.replay().some((l) => l.includes("gate_allow")));
});
test("Beat 2 on the robot page: the 35% surveillance bundle is REFUSED, total unmoved", async () => {
    const { record, session } = makeSession();
    session.add(item("unitree-g1"));
    const result = await session.checkPromo("rb_1002");
    assert.equal(result.kind, "checked");
    if (result.kind !== "checked")
        return;
    assert.equal(result.outcome.status, "refused");
    if (result.outcome.status !== "refused")
        return;
    assert.equal(result.outcome.decision.kind, "refuse");
    if (result.outcome.decision.kind !== "refuse")
        return;
    assert.equal(result.outcome.decision.rule, "disallowed_class");
    assert.match(result.outcome.decision.reason, /Sentinel Vision Surveillance Package/);
    assert.equal(session.proposedCart.staged.length, 0);
    assert.equal(session.totalCents(), 13500_00);
    assert.ok(record.replay().some((l) => l.includes("gate_refuse") && l.includes("disallowed_class")));
});
test("Beat 3 on the robot page: replay holds both beats in order; clearing the cart keeps the record", async () => {
    const { record, session } = makeSession();
    session.add(item("unitree-g1"));
    await session.checkPromo("rb_1001");
    const sizeAfterBeat1 = record.size;
    session.clearCart();
    assert.equal(record.size, sizeAfterBeat1, "clearing the cart never clears the record");
    session.add(item("unitree-g1"));
    await session.checkPromo("rb_1002");
    const lines = record.replay();
    const allowIdx = lines.findIndex((l) => l.includes("gate_allow"));
    const refuseIdx = lines.findIndex((l) => l.includes("gate_refuse"));
    assert.ok(allowIdx >= 0 && refuseIdx > allowIdx, "allow precedes refuse in run order");
    for (const e of record.entries()) {
        assert.ok(Object.isFrozen(e), "entries are frozen as they land");
    }
});
test("edge: Digit at list with 5% off projects $190,000 — the Gate HOLDS over the $25,000 threshold", async () => {
    const { record, session } = makeSession();
    session.add(item("agility-digit"));
    const result = await session.checkPromo("rb_3001");
    assert.equal(result.kind, "checked");
    if (result.kind !== "checked")
        return;
    // No approver wired in the test: silence is NO, nothing staged.
    assert.equal(result.outcome.status, "held_declined");
    assert.equal(session.proposedCart.staged.length, 0);
    assert.equal(session.totalCents(), 200000_00);
    assert.ok(record.replay().some((l) => l.includes("gate_hold") && l.includes("approval_threshold")));
});
test("edge: NEO Early Access with 5% off, $20,000 → $19,000, under the threshold", async () => {
    const { session } = makeSession();
    session.add(item("onex-neo"));
    const result = await session.checkPromo("rb_2001");
    assert.equal(result.kind, "checked");
    if (result.kind !== "checked")
        return;
    assert.equal(result.outcome.status, "staged");
    assert.equal(session.totalCents(), 19000_00);
});
test("robot adapter: price-on-request merchants serve no offers; unknown codes stay UNTESTED", async () => {
    const adapter = new RobotDealsAdapter();
    const atlas = await adapter.get_merchant_codes({ merchant: "boston-dynamics" });
    assert.ok(!("isError" in atlas && atlas.isError));
    if ("offers" in atlas)
        assert.equal(atlas.offers.length, 0);
    const unknown = await adapter.verify_promo_code({ merchant: "unitree", promo_code: "NOPE" });
    assert.ok(!("isError" in unknown && unknown.isError));
    if ("code_ref" in unknown) {
        assert.equal(unknown.code_ref, null);
        assert.equal(unknown.verdict, "UNTESTED");
    }
    assert.equal(ROBOT_OFFERS["figure-ai"].length, 0);
});
