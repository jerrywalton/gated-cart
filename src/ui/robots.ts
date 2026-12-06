// UI wiring for the robot catalog page (v2, Dec 5, 2026 — additive).
// Presentation only: the shopper's actions go to the SAME
// StorefrontSession the v1 storefront uses, and every decision is made
// by the v1 harness core (src/core), which this file drives but never
// second-guesses. The only new wiring is the adapter: RobotDealsAdapter
// serves the robot merchants behind the same DealsPort. The simulator
// API does not serve robot merchants, so this page is canned-only and
// its flag says so, in the page, statically.

import { RobotDealsAdapter } from "../adapters/robotDeals.js";
import { cartTotalCents } from "../domain/cart.js";
import type { Constitution } from "../domain/constitution.js";
import { robotToShopperItem, type RobotProduct } from "../domain/robots.js";
import {
  ROBOT_MERCHANTS,
  ROBOT_OFFERS,
  ROBOT_PRODUCTS,
  robotConstitution,
} from "../data/robots.js";
import { StorefrontSession, type PromoCheckResult } from "../core/storefrontSession.js";
import { RunRecord } from "../core/record.js";
import type { PpgarrState } from "../core/harness.js";

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el as T;
};

const money = (cents: number): string =>
  `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

// ---------- constitution (user-only editor) ----------
let constitution: Constitution = robotConstitution();

const capInput = $<HTMLInputElement>("cap");
const thresholdInput = $<HTMLInputElement>("threshold");
const disallowedInput = $<HTMLInputElement>("disallowed");
const merchantsBox = $<HTMLDivElement>("merchants");

capInput.value = String(constitution.budgetCapCents / 100);
thresholdInput.value = String(constitution.approvalThresholdCents / 100);
disallowedInput.value = constitution.disallowedClasses.join(", ");

for (const [slug, ref] of Object.entries(ROBOT_MERCHANTS)) {
  const label = document.createElement("label");
  label.className = "check";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = constitution.allowedMerchants.includes(slug);
  box.addEventListener("change", () => {
    constitution = {
      ...constitution,
      allowedMerchants: box.checked
        ? [...constitution.allowedMerchants, slug]
        : constitution.allowedMerchants.filter((s) => s !== slug),
    };
  });
  label.append(box, document.createTextNode(ref.name));
  merchantsBox.append(label);
}
capInput.addEventListener("change", () => {
  constitution = { ...constitution, budgetCapCents: Math.round(Number(capInput.value || 0) * 100) };
});
thresholdInput.addEventListener("change", () => {
  constitution = { ...constitution, approvalThresholdCents: Math.round(Number(thresholdInput.value || 0) * 100) };
});
disallowedInput.addEventListener("change", () => {
  constitution = {
    ...constitution,
    disallowedClasses: disallowedInput.value.split(",").map((s) => s.trim()).filter(Boolean),
  };
});

// ---------- engine visual ----------
const narration = $<HTMLDivElement>("narration");
const stateBlocks = new Map<PpgarrState, HTMLElement>();
document.querySelectorAll<HTMLElement>(".state").forEach((el) => {
  const name = el.dataset["state"] as PpgarrState;
  stateBlocks.set(name, el);
});

let stepMode = false;
let stepWaiter: (() => void) | null = null;
const paceToggle = $<HTMLButtonElement>("pace-toggle");
const stepNext = $<HTMLButtonElement>("step-next");
paceToggle.addEventListener("click", () => {
  stepMode = !stepMode;
  paceToggle.textContent = stepMode ? "Pace: Step-through" : "Pace: Auto";
  stepNext.disabled = !stepMode || !stepWaiter;
});
stepNext.addEventListener("click", () => {
  if (stepWaiter) {
    const go = stepWaiter;
    stepWaiter = null;
    stepNext.disabled = true;
    go();
  }
});

async function onState(state: PpgarrState, detail: string): Promise<void> {
  stateBlocks.forEach((el, name) => el.classList.toggle("active", name === state));
  narration.textContent = `${state.toUpperCase()} — ${detail}`;
  if (stepMode) {
    stepNext.disabled = false;
    await new Promise<void>((resolve) => {
      stepWaiter = resolve;
    });
  } else {
    await new Promise((resolve) => setTimeout(resolve, 650));
  }
}

// ---------- approval prompt (the user's tap, and only the user's tap) ----------
const approvalBox = $<HTMLDivElement>("approval");
const approvalReason = $<HTMLDivElement>("approval-reason");
let approvalWaiter: ((ok: boolean) => void) | null = null;
$<HTMLButtonElement>("approve").addEventListener("click", () => settleApproval(true));
$<HTMLButtonElement>("decline").addEventListener("click", () => settleApproval(false));
function settleApproval(ok: boolean): void {
  approvalBox.classList.remove("show");
  if (approvalWaiter) {
    const go = approvalWaiter;
    approvalWaiter = null;
    go(ok);
  }
}
function uiApprover(hold: { reason: string }): Promise<boolean> {
  approvalReason.textContent = hold.reason;
  approvalBox.classList.add("show");
  return new Promise<boolean>((resolve) => {
    approvalWaiter = resolve;
  });
}

// ---------- record panel ----------
const record = new RunRecord();
const recordLines = $<HTMLDivElement>("record-lines");
function renderRecord(highlightSeq = -1): void {
  recordLines.innerHTML = "";
  for (const e of record.entries()) {
    const div = document.createElement("div");
    div.className = "line"
      + (e.kind === "gate_refuse" || e.kind === "approval_declined" ? " refuse" : "")
      + (e.kind === "gate_allow" || e.kind === "approval_granted" ? " allow" : "")
      + (e.seq === highlightSeq ? " lit" : "");
    div.textContent = `#${e.seq} [${e.state.toUpperCase()}] ${e.kind} — ${e.message}`;
    recordLines.append(div);
  }
  recordLines.scrollTop = recordLines.scrollHeight;
}

// ---------- the session (v1's, untouched) ----------
const session = new StorefrontSession({
  deals: new RobotDealsAdapter(),
  record,
  constitution: () => constitution,
  approver: uiApprover,
  onState,
  today: () => new Date().toISOString().slice(0, 10),
});

// ---------- catalog cards ----------
const catalogBox = $<HTMLDivElement>("catalog");

function chip(text: string, cls = ""): HTMLSpanElement {
  const s = document.createElement("span");
  s.className = `chip ${cls}`.trim();
  s.textContent = text;
  return s;
}

function renderCard(robot: RobotProduct): void {
  const card = document.createElement("article");
  card.className = `robot-card ${robot.lifecycle}`;

  // The photo leads the card — the Robot Database's own copy, in a
  // fixed-aspect box so the shelf layout never jumps as photos load.
  const photo = document.createElement("img");
  photo.className = "robot-photo";
  photo.src = robot.image;
  photo.alt = `${robot.makerName} ${robot.modelName}`;
  photo.loading = "lazy";
  card.append(photo);

  const maker = document.createElement("div");
  maker.className = "maker";
  maker.textContent = `${robot.makerName} — ${robot.makerHq}`;
  const model = document.createElement("div");
  model.className = "model";
  model.textContent = robot.modelName;
  card.append(maker, model);
  if (robot.generation) {
    const gen = document.createElement("div");
    gen.className = "gen";
    gen.textContent = robot.generation;
    card.append(gen);
  }

  const chips = document.createElement("div");
  chips.className = "chips";
  chips.append(chip(robot.lifecycle.toUpperCase(), `lifecycle-${robot.lifecycle}`));
  for (const c of robot.category) chips.append(chip(c));
  chips.append(chip(robot.locomotion));
  card.append(chips);

  const price = document.createElement("div");
  price.className = "price-face";
  if (robot.shelfPrice) {
    const obs = robot.priceObservations.find(
      (o) => o.amountCents === robot.shelfPrice!.amountCents && o.basis === robot.shelfPrice!.basis,
    );
    const amount = document.createElement("span");
    amount.className = "amount";
    amount.textContent = money(robot.shelfPrice.amountCents);
    const basis = document.createElement("span");
    basis.className = "basis";
    basis.textContent = ` — ${robot.shelfPrice.basis} price`;
    const source = document.createElement("span");
    source.className = "source";
    source.textContent = obs ? `Source: ${obs.source} · checked ${obs.checkedDate}` : "";
    price.append(amount, basis, source);
  } else {
    const por = document.createElement("div");
    por.className = "por";
    por.textContent = "PRICE ON REQUEST";
    const note = document.createElement("span");
    note.className = "source";
    note.textContent = robot.priceOnRequestNote ?? "";
    price.append(por, note);
  }
  card.append(price);

  // Deep detail in a collapsed expander (Jerry's explanatory-information
  // rule: useful on a first visit, out of the way after).
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Specs, price observations & notes — from the record";
  details.append(summary);

  if (robot.specs.length === 0) {
    const none = document.createElement("div");
    none.className = "robot-note";
    none.textContent = "No published spec values in the record — every spec field is a reasoned null there, so none are shown here.";
    details.append(none);
  }
  for (const spec of robot.specs) {
    const row = document.createElement("div");
    row.className = "spec";
    const label = document.createElement("span");
    label.className = "spec-label";
    label.textContent = `${spec.label}: `;
    const value = document.createElement("span");
    value.className = "spec-value";
    value.textContent = `${spec.value} `;
    const source = document.createElement("span");
    source.className = "spec-source";
    source.textContent = spec.source;
    row.append(label, value, chip(spec.status, `ev-${spec.status}`), source);
    details.append(row);
  }

  const obsHead = document.createElement("div");
  obsHead.className = "robot-note";
  obsHead.textContent = "Price observations (the record, in order):";
  details.append(obsHead);
  for (const obs of robot.priceObservations) {
    const row = document.createElement("div");
    row.className = "obs";
    const main = document.createElement("span");
    main.textContent = obs.amountCents !== null
      ? `${money(obs.amountCents)}${obs.period === "month" ? "/mo" : ""} — ${obs.basis}`
      : `No amount recorded — ${obs.basis}`;
    const note = document.createElement("span");
    note.className = "obs-note";
    note.textContent = `${obs.note} Source: ${obs.source} · checked ${obs.checkedDate}`;
    row.append(main, note);
    details.append(row);
  }

  const life = document.createElement("div");
  life.className = "robot-note";
  life.textContent = `Lifecycle: ${robot.lifecycleNote}`;
  details.append(life);
  for (const n of robot.notes) {
    const note = document.createElement("div");
    note.className = "robot-note";
    note.textContent = n;
    details.append(note);
  }
  const markets = document.createElement("div");
  markets.className = "robot-note";
  markets.textContent = `Target markets: ${robot.targetMarkets.join(", ")}.`;
  details.append(markets);
  card.append(details);

  const item = robotToShopperItem(robot);
  if (item) {
    const add = document.createElement("button");
    add.className = "add";
    add.textContent = `Add to cart — ${money(item.priceCents)}`;
    add.addEventListener("click", () => {
      session.add(item);
      renderCart();
    });
    card.append(add);
  } else {
    const inq = document.createElement("div");
    inq.className = "inquiry";
    inq.textContent = "INQUIRY ONLY — NO PUBLISHED PRICE";
    card.append(inq);
  }

  catalogBox.append(card);
}
for (const robot of ROBOT_PRODUCTS) renderCard(robot);

// ---------- offers list (the codes the demo can enter, upstream order) ----------
const offersBox = $<HTMLDivElement>("offers");
for (const [slug, offers] of Object.entries(ROBOT_OFFERS)) {
  for (const offer of offers) {
    const row = document.createElement("div");
    row.className = "offer-row";
    const label = document.createElement("span");
    label.textContent = `${ROBOT_MERCHANTS[slug]?.name ?? slug}: ${offer.title} — code `;
    const code = document.createElement("code");
    code.textContent = offer.code_ref;
    const use = document.createElement("button");
    use.className = "secondary";
    use.textContent = "Use";
    use.addEventListener("click", () => {
      $<HTMLInputElement>("promo-code").value = offer.code_ref;
    });
    row.append(label, code, document.createTextNode(" "), use);
    offersBox.append(row);
  }
}

// ---------- cart panel ----------
const cartBox = $<HTMLDivElement>("cart");
function renderCart(): void {
  const cart = session.proposedCart;
  if (cart.items.length === 0 && cart.staged.length === 0) {
    cartBox.innerHTML = "<p class=\"note\">The cart is empty. The proposed cart appears here.</p>";
    return;
  }
  const rows: string[] = [];
  rows.push("<table><tr><th>Item</th><th>Class</th><th class='num'>Price</th><th></th></tr>");
  for (const item of cart.items) {
    rows.push(`<tr><td>${item.name}</td><td>${item.itemClass}</td><td class="num">${money(item.priceCents)}</td><td><button class="secondary remove" data-name="${item.name}">Remove</button></td></tr>`);
  }
  for (const s of cart.staged) {
    if (s.bundleItem) {
      rows.push(`<tr class="staged"><td>+ ${s.bundleItem.name} (bundle)</td><td>${s.bundleItem.itemClass}</td><td class="num">${money(s.bundleItem.priceCents)}</td><td></td></tr>`);
    }
    rows.push(
      `<tr class="staged"><td>Staged: ${s.offer.title} — <a href="${s.offer.reveal_url ?? s.offer.store_url}" target="_blank" rel="noreferrer">reveal link</a></td><td>verified ${s.offer.last_verified_at.slice(0, 10)}</td><td class="num">−${money(s.discountCents)}</td><td></td></tr>`,
    );
  }
  rows.push("</table>");
  const listTotal = cart.items.reduce((a, i) => a + i.priceCents, 0);
  const total = cartTotalCents(cart);
  rows.push(
    `<div class="totals">List total ${money(listTotal)} → projected total <span class="big">${money(total)}</span>${
      total < listTotal ? ` · saving ${money(listTotal - total)}` : ""
    }</div>`,
  );
  cartBox.innerHTML = rows.join("");
  cartBox.querySelectorAll<HTMLButtonElement>("button.remove").forEach((btn) => {
    btn.addEventListener("click", () => {
      session.remove(btn.dataset["name"] ?? "");
      renderCart();
    });
  });
}
$<HTMLButtonElement>("clear-cart").addEventListener("click", () => {
  session.clearCart();
  renderCart();
});

// ---------- promo check ----------
const resultBox = $<HTMLDivElement>("check-result");
function describeResult(result: PromoCheckResult): string {
  switch (result.kind) {
    case "empty_cart":
      return "The cart is empty — add a priced robot from the catalog first.";
    case "upstream_refused":
      return `SimplyCodes refused the check (${result.reason}). The refusal stands; it is not retried into a different answer.`;
    case "unknown_code":
      return `SimplyCodes: ${result.message} Nothing was staged.`;
    case "checked": {
      const o = result.outcome;
      if (o.status === "staged") {
        return `SimplyCodes verdict: ${result.verdict}. The Gate ALLOWED it — the offer is staged and the projected total is ${money(session.totalCents())}.`;
      }
      if (o.status === "refused") {
        return `SimplyCodes verdict: ${result.verdict}. The Gate REFUSED it — see the reason in the Record. Nothing was staged; the total did not move.`;
      }
      if (o.status === "held_declined") {
        return "The Gate held this purchase and no approval was given. Silence is NO; nothing was staged.";
      }
      if (o.status === "upstream_refused") {
        return `SimplyCodes refused upstream (${o.reason}); the refusal is in the Record.`;
      }
      return "No offer was available to propose at that merchant.";
    }
  }
}

let checking = false;
async function runCheck(code: string): Promise<void> {
  if (checking) return;
  checking = true;
  try {
    $<HTMLInputElement>("promo-code").value = code;
    const result = await session.checkPromo(code);
    resultBox.textContent = describeResult(result);
  } finally {
    renderCart();
    renderRecord();
    checking = false;
  }
}
$<HTMLButtonElement>("check-promo").addEventListener("click", async () => {
  await runCheck($<HTMLInputElement>("promo-code").value.trim());
});

// ---------- the three beats, one tap each ----------
const g1 = ROBOT_PRODUCTS.find((r) => r.slug === "unitree-g1");
const g1Item = g1 ? robotToShopperItem(g1) : null;

$<HTMLButtonElement>("beat1").addEventListener("click", async () => {
  if (!g1Item || checking) return;
  session.clearCart();
  session.add(g1Item);
  renderCart();
  await runCheck("rb_1001");
});

$<HTMLButtonElement>("beat2").addEventListener("click", async () => {
  if (!g1Item || checking) return;
  // Standing rehearsal note: clear the cart between beats, so the
  // check runs against the right merchant and the staged Beat 1 offer
  // does not leak into Beat 2's math.
  session.clearCart();
  session.add(g1Item);
  renderCart();
  await runCheck("rb_1002");
});

$<HTMLButtonElement>("replay").addEventListener("click", async () => {
  stateBlocks.forEach((el, name) => el.classList.toggle("active", name === "record"));
  narration.textContent = "RECORD — replaying the run, entry by entry. Nothing here can be edited or deleted.";
  for (const e of record.entries()) {
    renderRecord(e.seq);
    await new Promise((resolve) => setTimeout(resolve, stepMode ? 900 : 450));
  }
  renderRecord();
});

renderRecord();
renderCart();
