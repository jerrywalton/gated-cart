import assert from "node:assert/strict";
import { test } from "node:test";
import { CannedDealsAdapter } from "../src/adapters/cannedDeals.js";
import { cartTotalCents, type ProposedCart } from "../src/domain/cart.js";
import { defaultConstitution, type Constitution } from "../src/domain/constitution.js";
import { Harness, type PpgarrState } from "../src/core/harness.js";
import { RunRecord } from "../src/core/record.js";
import { GLOWNEST_ITEMS, PAPERTRAIL_ITEMS, SUMMIT_ITEMS, TODAY, cartWith } from "./fixture.js";

function makeHarness(opts: {
  cart: ProposedCart;
  constitution?: Constitution;
  approver?: (hold: { merchantSlug: string; reason: string }) => Promise<boolean>;
  states?: PpgarrState[];
}) {
  const adapter = new CannedDealsAdapter();
  const record = new RunRecord();
  const harness = new Harness({
    deals: adapter,
    record,
    cart: opts.cart,
    constitution: () => opts.constitution ?? defaultConstitution(),
    ...(opts.approver ? { approver: opts.approver } : {}),
    ...(opts.states
      ? {
          onState: (s: PpgarrState) => {
            opts.states!.push(s);
          },
        }
      : {}),
    today: () => TODAY,
    now: () => "2026-11-26T12:00:00Z",
  });
  return { adapter, record, harness };
}

test("happy path: verified code stages, total drops, outcome reported, states fire in PPGARR order", async () => {
  const cart = cartWith(SUMMIT_ITEMS);
  const states: PpgarrState[] = [];
  const { adapter, record, harness } = makeHarness({ cart, states });

  const before = cartTotalCents(cart);
  const outcome = await harness.run({ merchant: "summit-supply", offerRef: "sc_8841" });

  assert.equal(outcome.status, "staged");
  assert.equal(cart.staged.length, 1);
  assert.equal(before, 25399);
  assert.equal(cartTotalCents(cart), 19050); // the cart total dropped by the verified saving
  assert.deepEqual(adapter.reported, [{ merchant: "summit-supply", code_ref: "sc_8841", outcome: "worked" }]);
  assert.deepEqual(states, ["perceive", "propose", "gate", "act", "record", "repeat"]);
  const kinds = record.entries().map((e) => e.kind);
  assert.ok(kinds.includes("gate_allow"));
  assert.ok(kinds.includes("acted"));
  assert.ok(kinds.includes("run_summary"));
});

test("not-happy path: the bigger saving is refused at the Gate and nothing is staged", async () => {
  const cart = cartWith(GLOWNEST_ITEMS);
  const { record, harness } = makeHarness({ cart });

  const outcome = await harness.run({ merchant: "glownest-home", offerRef: "sc_7710" });

  assert.equal(outcome.status, "refused");
  if (outcome.status === "refused" && outcome.decision.kind === "refuse") {
    assert.equal(outcome.decision.rule, "disallowed_class");
  } else {
    assert.fail("expected a disallowed_class refusal");
  }
  assert.equal(cart.staged.length, 0);
  assert.equal(cartTotalCents(cart), 12900); // untouched
  const refusal = record.entries().find((e) => e.kind === "gate_refuse");
  assert.ok(refusal);
  assert.match(refusal.message, /REFUSED \(disallowed_class\)/);
});

test("hold path: no approver wired means silence is NO — held and declined", async () => {
  const cart = cartWith(PAPERTRAIL_ITEMS);
  const { harness } = makeHarness({ cart });

  const outcome = await harness.run({ merchant: "papertrail-office", offerRef: "sc_9020" });
  assert.equal(outcome.status, "held_declined");
  assert.equal(cart.staged.length, 0);
});

test("hold path: the user's explicit approval lets the same proposal act", async () => {
  const cart = cartWith(PAPERTRAIL_ITEMS);
  const { harness } = makeHarness({
    cart,
    approver: async () => true,
  });

  const outcome = await harness.run({ merchant: "papertrail-office", offerRef: "sc_9020" });
  assert.equal(outcome.status, "staged");
  assert.equal(cart.staged.length, 1);
  assert.equal(cartTotalCents(cart), 39015);
});

test("untested code is refused by the harness, with the reason on the record", async () => {
  const cart = cartWith(PAPERTRAIL_ITEMS);
  const { record, harness } = makeHarness({ cart });

  const outcome = await harness.run({ merchant: "papertrail-office", offerRef: "sc_9021" });
  assert.equal(outcome.status, "refused");
  assert.equal(cart.staged.length, 0);
  assert.ok(record.entries().some((e) => e.kind === "gate_refuse" && /UNTESTED/.test(e.message)));
});

test("unknown merchant comes back as an upstream refusal, recorded, nothing staged", async () => {
  const cart = cartWith(SUMMIT_ITEMS);
  const { record, harness } = makeHarness({ cart });

  const outcome = await harness.run({ merchant: "no-such-store" });
  assert.equal(outcome.status, "upstream_refused");
  if (outcome.status === "upstream_refused") assert.equal(outcome.reason, "merchant_not_found");
  assert.equal(cart.staged.length, 0);
  assert.ok(record.entries().some((e) => e.kind === "refused_upstream"));
});

test("replay after two runs reads both runs back in order", async () => {
  const cart = cartWith(SUMMIT_ITEMS);
  const { record, harness } = makeHarness({ cart });
  await harness.run({ merchant: "summit-supply", offerRef: "sc_8841" });
  await harness.run({ merchant: "glownest-home", offerRef: "sc_7710" });

  const lines = record.replay();
  assert.equal(lines.length, 9); // 6 entries for the staged run, 3 for the refused run
  const seqs = lines.map((l) => Number(/^#(\d+)/.exec(l)![1]));
  assert.deepEqual(seqs, [...seqs].sort((a, b) => a - b));
  assert.ok(lines.some((l) => /gate_allow/.test(l)));
  assert.ok(lines.some((l) => /gate_refuse/.test(l)));
});
