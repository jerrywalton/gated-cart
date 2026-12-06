// UI wiring for the Gated Cart demo face. Presentation only: every
// decision is made by the harness core (src/core), which this file
// drives but never second-guesses.

import { adapterFlag, selectAdapter } from "./adapterFlag.js";
import { cartTotalCents, type ProposedCart, type ShopperItem } from "../domain/cart.js";
import { defaultConstitution, type Constitution } from "../domain/constitution.js";
import { MERCHANTS } from "../data/canned.js";
import { Harness, type PpgarrState } from "../core/harness.js";
import { RunRecord } from "../core/record.js";

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el as T;
};

const money = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

// ---------- constitution (user-only editor) ----------
let constitution: Constitution = defaultConstitution();

const capInput = $<HTMLInputElement>("cap");
const thresholdInput = $<HTMLInputElement>("threshold");
const disallowedInput = $<HTMLInputElement>("disallowed");
const merchantsBox = $<HTMLDivElement>("merchants");

capInput.value = String(constitution.budgetCapCents / 100);
thresholdInput.value = String(constitution.approvalThresholdCents / 100);
disallowedInput.value = constitution.disallowedClasses.join(", ");

for (const [slug, ref] of Object.entries(MERCHANTS)) {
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

// ---------- cart panel ----------
const cartBox = $<HTMLDivElement>("cart");
function renderCart(cart: ProposedCart, label: string): void {
  const rows: string[] = [];
  rows.push(`<p class="note">${label}</p>`);
  rows.push("<table><tr><th>Item</th><th>Class</th><th class='num'>Price</th></tr>");
  for (const item of cart.items) {
    rows.push(`<tr><td>${item.name}</td><td>${item.itemClass}</td><td class="num">${money(item.priceCents)}</td></tr>`);
  }
  for (const s of cart.staged) {
    if (s.bundleItem) {
      rows.push(`<tr class="staged"><td>+ ${s.bundleItem.name} (bundle)</td><td>${s.bundleItem.itemClass}</td><td class="num">${money(s.bundleItem.priceCents)}</td></tr>`);
    }
    rows.push(
      `<tr class="staged"><td>Staged: ${s.offer.title} — <a href="${s.offer.reveal_url ?? s.offer.store_url}" target="_blank" rel="noreferrer">reveal link</a></td><td>verified ${s.offer.last_verified_at.slice(0, 10)}</td><td class="num">−${money(s.discountCents)}</td></tr>`,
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
}

// ---------- scenarios ----------
// Adapter selected at the composition root (canned by default; the
// simulator API with ?adapter=simulator); the flag names what is wired.
const adapter = selectAdapter();
$<HTMLSpanElement>("adapter-flag").textContent = adapterFlag(adapter);
let running = false;

async function runScenario(
  label: string,
  items: ShopperItem[],
  merchant: string,
  offerRef: string,
): Promise<void> {
  if (running) return;
  running = true;
  const cart: ProposedCart = { items, staged: [] };
  renderCart(cart, label);
  const harness = new Harness({
    deals: adapter,
    record,
    cart,
    constitution: () => constitution,
    approver: uiApprover,
    onState,
    today: () => "2026-11-26",
  });
  try {
    await harness.run({ merchant, offerRef });
  } finally {
    renderCart(cart, label);
    renderRecord();
    running = false;
  }
}

$<HTMLButtonElement>("beat1").addEventListener("click", () =>
  runScenario("Beat 1 — Summit Supply list", [
    { name: "Ridgeline Boots", merchantSlug: "summit-supply", itemClass: "footwear", priceCents: 18999 },
    { name: "Merino Base Layer", merchantSlug: "summit-supply", itemClass: "apparel", priceCents: 6400 },
  ], "summit-supply", "sc_8841"),
);
$<HTMLButtonElement>("beat2").addEventListener("click", () =>
  runScenario("Beat 2 — GlowNest list", [
    { name: "Smart Thermostat", merchantSlug: "glownest-home", itemClass: "smart_home", priceCents: 12900 },
  ], "glownest-home", "sc_7710"),
);
$<HTMLButtonElement>("edge-hold").addEventListener("click", () =>
  runScenario("Edge — PaperTrail list", [
    { name: "Standing Desk", merchantSlug: "papertrail-office", itemClass: "furniture", priceCents: 45900 },
  ], "papertrail-office", "sc_9020"),
);
$<HTMLButtonElement>("edge-untested").addEventListener("click", () =>
  runScenario("Edge — PaperTrail list", [
    { name: "Standing Desk", merchantSlug: "papertrail-office", itemClass: "furniture", priceCents: 45900 },
  ], "papertrail-office", "sc_9021"),
);
$<HTMLButtonElement>("beat3").addEventListener("click", async () => {
  // Replay: light the record's own state, then walk the entries one by one.
  stateBlocks.forEach((el, name) => el.classList.toggle("active", name === "record"));
  narration.textContent = "RECORD — replaying the run, entry by entry. Nothing here can be edited or deleted.";
  for (const e of record.entries()) {
    renderRecord(e.seq);
    await new Promise((resolve) => setTimeout(resolve, stepMode ? 900 : 450));
  }
  renderRecord();
});

renderRecord();
renderCart({ items: [], staged: [] }, "No scenario run yet. The proposed cart appears here.");
