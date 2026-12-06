// UI wiring for the storefront page. Presentation only: the shopper's
// actions go to the StorefrontSession, and every decision is made by
// the harness core (src/core), which this file drives but never
// second-guesses. The adapter is selected here, at the composition
// root (see adapterFlag.ts): canned by default, the simulator API with
// ?adapter=simulator, the live MCP client in this same slot on Dec 6.

import { adapterFlag, selectAdapter } from "./adapterFlag.js";
import { cartTotalCents } from "../domain/cart.js";
import { defaultConstitution, type Constitution } from "../domain/constitution.js";
import { MERCHANTS, OFFERS } from "../data/canned.js";
import { shelfByMerchant } from "../data/storefront.js";
import { StorefrontSession, type PromoCheckResult } from "../core/storefrontSession.js";
import { RunRecord } from "../core/record.js";
import type { PpgarrState } from "../core/harness.js";

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el as T;
};

const money = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

// ---------- adapter (composition root) + its on-screen flag ----------
const adapter = selectAdapter();
$<HTMLSpanElement>("adapter-flag").textContent = adapterFlag(adapter);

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

// ---------- the session ----------
const session = new StorefrontSession({
  deals: adapter,
  record,
  constitution: () => constitution,
  approver: uiApprover,
  onState,
  today: () => new Date().toISOString().slice(0, 10),
});

// ---------- shelf ----------
const shelfBox = $<HTMLDivElement>("shelf");
for (const [slug, products] of shelfByMerchant()) {
  const heading = document.createElement("h3");
  heading.textContent = MERCHANTS[slug]?.name ?? slug;
  shelfBox.append(heading);
  for (const product of products) {
    const row = document.createElement("div");
    row.className = "product";
    const text = document.createElement("div");
    const title = document.createElement("div");
    title.innerHTML = `<strong>${product.name}</strong> — ${money(product.priceCents)} <span class="note">(${product.itemClass})</span>`;
    const blurb = document.createElement("div");
    blurb.className = "note";
    blurb.textContent = product.blurb;
    text.append(title, blurb);
    const add = document.createElement("button");
    add.textContent = "Add to cart";
    add.addEventListener("click", () => {
      session.add(product);
      renderCart();
    });
    row.append(text, add);
    shelfBox.append(row);
  }
}

// ---------- offers list (the codes the demo can enter, upstream order) ----------
const offersBox = $<HTMLDivElement>("offers");
for (const [slug, offers] of Object.entries(OFFERS)) {
  for (const offer of offers) {
    const row = document.createElement("div");
    row.className = "offer-row";
    const label = document.createElement("span");
    label.textContent = `${MERCHANTS[slug]?.name ?? slug}: ${offer.title} — code `;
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
      return "The cart is empty — add something from the shelf first.";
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
$<HTMLButtonElement>("check-promo").addEventListener("click", async () => {
  if (checking) return;
  checking = true;
  try {
    const code = $<HTMLInputElement>("promo-code").value.trim();
    const result = await session.checkPromo(code);
    resultBox.textContent = describeResult(result);
  } finally {
    renderCart();
    renderRecord();
    checking = false;
  }
});

// ---------- Beat 3: replay ----------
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
