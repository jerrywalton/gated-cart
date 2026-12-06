// The simulator path, end to end over real HTTP: the simulator service
// runs in-test on an ephemeral port, and the SimulatorDealsAdapter —
// a real MCP client (initialize handshake, session header, tools/call) —
// drives the same StorefrontSession the canned path drives. The three
// beats must behave identically to the canned path, because the Gate,
// not the data source, is what refuses Beat 2.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createSimulatorServer } from "../simulator/server.js";
import { SimulatorDealsAdapter } from "../src/adapters/simulatorDeals.js";
import { defaultConstitution } from "../src/domain/constitution.js";
import { isRefusal } from "../src/domain/mcp.js";
import { STOREFRONT_PRODUCTS } from "../src/data/storefront.js";
import { StorefrontSession } from "../src/core/storefrontSession.js";
import { RunRecord } from "../src/core/record.js";
import { TODAY } from "./fixture.js";
let server;
let baseUrl;
let adapter;
before(async () => {
    server = createSimulatorServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
    adapter = new SimulatorDealsAdapter(baseUrl);
});
after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
});
function product(name) {
    const p = STOREFRONT_PRODUCTS.find((x) => x.name === name);
    assert.ok(p, `catalog carries ${name}`);
    return p;
}
function makeSession() {
    const record = new RunRecord();
    const session = new StorefrontSession({
        deals: adapter,
        record,
        constitution: () => defaultConstitution(),
        today: () => TODAY,
        now: () => "2026-11-26T12:00:00Z",
    });
    return { record, session };
}
test("handshake: initialize answers the MCP protocol version and issues a session id", async () => {
    const res = await fetch(`${baseUrl}/mcp/deals`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "initialize",
            params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } },
        }),
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("mcp-session-id") ?? "", /^sim-/);
    const body = (await res.json());
    assert.equal(body.result.protocolVersion, "2025-06-18");
    assert.match(body.result.serverInfo.name, /simulator/);
});
test("tools/list names the five deals tools, verbatim", async () => {
    const res = await fetch(`${baseUrl}/mcp/deals`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
    });
    const body = (await res.json());
    assert.deepEqual(body.result.tools.map((t) => t.name).sort(), [
        "axioms_resolve_checkout",
        "get_merchant_codes",
        "get_merchant_verification",
        "report_code_outcome",
        "verify_promo_code",
    ]);
});
test("Beat 1 over the wire: allowed code drops the cart $253.99 → $190.50", async () => {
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
test("Beat 2 over the wire: the simulator serves the code; the Gate refuses it as a disallowed class", async () => {
    // The simulator's verdict on the code itself is VERIFIED_OK — the
    // refusal must come from the Gate's disallowed_class rule, exactly as
    // on the canned path.
    const verify = await adapter.verify_promo_code({ merchant: "glownest-home", promo_code: "sc_7710" });
    assert.ok(!isRefusal(verify));
    if (isRefusal(verify))
        return;
    assert.equal(verify.verdict, "VERIFIED_OK");
    assert.equal(verify.code_ref, "sc_7710");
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
    assert.equal(session.proposedCart.staged.length, 0);
    assert.equal(session.totalCents(), 12900);
    assert.ok(record.replay().some((l) => l.includes("gate_refuse") && l.includes("disallowed_class")));
});
test("Beat 3 over the wire: the record replays both beats in order, frozen", async () => {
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
test("Explorer semantics on the wire: reveal-only, never a literal code, price always null", async () => {
    const codes = await adapter.get_merchant_codes({ merchant: "summit-supply" });
    assert.ok(!isRefusal(codes));
    if (isRefusal(codes))
        return;
    assert.equal(codes.serving_mode, "reveal");
    assert.equal(codes.tier, "explorer");
    assert.ok(codes.offers.length > 0);
    for (const offer of codes.offers) {
        assert.ok(offer.reveal_url, "every offer carries a reveal_url");
        assert.ok(!("code" in offer), "no offer carries a literal code on Explorer");
    }
    const resolved = await adapter.axioms_resolve_checkout({ merchant: "summit-supply" });
    assert.ok(!isRefusal(resolved));
    if (isRefusal(resolved))
        return;
    assert.equal(resolved.status, "ok");
    assert.equal(resolved.price, null);
    assert.equal(resolved.checkout_link, codes.offers[0]?.reveal_url);
});
test("an untested code over the wire: UNTESTED, code_ref null, no guess", async () => {
    const verify = await adapter.verify_promo_code({ merchant: "glownest-home", promo_code: "NOT-A-REAL-CODE" });
    assert.ok(!isRefusal(verify));
    if (isRefusal(verify))
        return;
    assert.equal(verify.verdict, "UNTESTED");
    assert.equal(verify.code_ref, null);
});
test("an unknown merchant over the wire: a merchant_not_found refusal", async () => {
    const codes = await adapter.get_merchant_codes({ merchant: "no-such-merchant" });
    assert.ok(isRefusal(codes));
    if (!isRefusal(codes))
        return;
    assert.equal(codes.reason, "merchant_not_found");
    assert.match(codes.message, /simulator/i);
});
test("report_code_outcome over the wire: recorded, with the simulator's standing note", async () => {
    const report = await adapter.report_code_outcome({
        merchant: "summit-supply",
        code_ref: "sc_8841",
        outcome: "worked",
        discount_value_cents: 6349,
    });
    assert.ok(!isRefusal(report));
    if (isRefusal(report))
        return;
    assert.equal(report.recorded, true);
    assert.equal(report.outcome, "worked");
    assert.match(report.standing_note, /simulator/i);
});
test("a dead simulator maps to a retrieval_failure refusal, never a throw", async () => {
    const dead = new SimulatorDealsAdapter("http://127.0.0.1:1");
    const verify = await dead.verify_promo_code({ merchant: "summit-supply", promo_code: "sc_8841" });
    assert.ok(isRefusal(verify));
    if (!isRefusal(verify))
        return;
    assert.equal(verify.reason, "retrieval_failure");
});
