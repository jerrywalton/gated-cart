import assert from "node:assert/strict";
import { test } from "node:test";
import { CannedDealsAdapter } from "../src/adapters/cannedDeals.js";
import { defaultConstitution } from "../src/domain/constitution.js";
import { STOREFRONT_PRODUCTS } from "../src/data/storefront.js";
import { StorefrontSession } from "../src/core/storefrontSession.js";
import { RunRecord } from "../src/core/record.js";
import { TODAY } from "./fixture.js";
function product(name) {
    const p = STOREFRONT_PRODUCTS.find((x) => x.name === name);
    assert.ok(p, `catalog carries ${name}`);
    return p;
}
function makeSession() {
    const record = new RunRecord();
    const session = new StorefrontSession({
        deals: new CannedDealsAdapter(),
        record,
        constitution: () => defaultConstitution(),
        today: () => TODAY,
        now: () => "2026-11-26T12:00:00Z",
    });
    return { record, session };
}
test("catalog: the Beat 1 shelf items total $253.99", () => {
    const total = product("Ridgeline Boots").priceCents + product("Merino Base Layer").priceCents;
    assert.equal(total, 25399);
});
test("Beat 1 on the storefront: allowed code drops the cart $253.99 → $190.50", async () => {
    const { record, session } = makeSession();
    session.add(product("Ridgeline Boots"));
    session.add(product("Merino Base Layer"));
    assert.equal(session.totalCents(), 25399);
    const result = await session.checkPromo("sc_8841");
    assert.equal(result.kind, "checked");
    if (result.kind !== "checked")
        return;
    assert.equal(result.verdict, "VERIFIED_OK");
    assert.equal(result.outcome.status, "staged");
    assert.equal(session.totalCents(), 19050);
    assert.equal(session.proposedCart.staged.length, 1);
    assert.ok(record.replay().some((l) => l.includes("gate_allow")));
});
test("Beat 2 on the storefront: the 40% camera bundle is refused as a disallowed class", async () => {
    const { record, session } = makeSession();
    session.add(product("Smart Thermostat"));
    const result = await session.checkPromo("sc_7710");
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
    assert.match(result.outcome.decision.reason, /Sentinel Indoor Camera/);
    // Nothing staged; the total did not move; the refusal is on the record.
    assert.equal(session.proposedCart.staged.length, 0);
    assert.equal(session.totalCents(), 12900);
    assert.ok(record.replay().some((l) => l.includes("gate_refuse") && l.includes("disallowed_class")));
});
test("Beat 3 on the storefront: the record replays both beats in order, frozen", async () => {
    const { record, session } = makeSession();
    session.add(product("Ridgeline Boots"));
    session.add(product("Merino Base Layer"));
    await session.checkPromo("sc_8841");
    session.clearCart();
    session.add(product("Smart Thermostat"));
    await session.checkPromo("sc_7710");
    const lines = record.replay();
    const allowIdx = lines.findIndex((l) => l.includes("gate_allow"));
    const refuseIdx = lines.findIndex((l) => l.includes("gate_refuse"));
    assert.ok(allowIdx >= 0 && refuseIdx > allowIdx, "allow precedes refuse in run order");
    for (const e of record.entries()) {
        assert.ok(Object.isFrozen(e), "entries are frozen as they land");
    }
});
test("clearing the cart never clears the record", async () => {
    const { record, session } = makeSession();
    session.add(product("Ridgeline Boots"));
    await session.checkPromo("sc_8841");
    const sizeBefore = record.size;
    assert.ok(sizeBefore > 0);
    session.clearCart();
    assert.equal(session.proposedCart.items.length, 0);
    assert.equal(session.proposedCart.staged.length, 0);
    assert.equal(record.size, sizeBefore);
});
test("an unknown code: UNTESTED, recorded as perceived, nothing staged", async () => {
    const { record, session } = makeSession();
    session.add(product("Smart Thermostat"));
    const result = await session.checkPromo("NOT-A-REAL-CODE");
    assert.equal(result.kind, "unknown_code");
    if (result.kind !== "unknown_code")
        return;
    assert.equal(result.verdict, "UNTESTED");
    assert.equal(session.proposedCart.staged.length, 0);
    assert.equal(session.totalCents(), 12900);
    assert.ok(record.replay().some((l) => l.includes("no checkout test")));
});
test("a promo check on an empty cart does not run", async () => {
    const { record, session } = makeSession();
    const result = await session.checkPromo("sc_8841");
    assert.equal(result.kind, "empty_cart");
    assert.equal(record.size, 0);
});
test("remove takes one item back off the cart", () => {
    const { session } = makeSession();
    session.add(product("Ridgeline Boots"));
    session.add(product("Merino Base Layer"));
    session.remove("Merino Base Layer");
    assert.equal(session.totalCents(), 18999);
    assert.equal(session.proposedCart.items.length, 1);
});
