// Demo timing pass — measures the three beats end to end on the
// storefront, at the page's own Auto pacing (650 ms per state entry,
// 450 ms per replayed record entry — the constants in src/ui). Engine
// time without pacing is measured too, so the report separates the
// machine's share from the presenter's. Run after `npm run build`:
//   node scripts/time-demo.mjs

import { performance } from "node:perf_hooks";
import { CannedDealsAdapter } from "../dist/src/adapters/cannedDeals.js";
import { defaultConstitution } from "../dist/src/domain/constitution.js";
import { STOREFRONT_PRODUCTS } from "../dist/src/data/storefront.js";
import { StorefrontSession } from "../dist/src/core/storefrontSession.js";
import { RunRecord } from "../dist/src/core/record.js";

const STATE_MS = 650;   // Auto pace per state entry (src/ui onState)
const REPLAY_MS = 450;  // Auto pace per record entry on replay
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const product = (name) => STOREFRONT_PRODUCTS.find((p) => p.name === name);

function makeSession(paced) {
  const record = new RunRecord();
  const session = new StorefrontSession({
    deals: new CannedDealsAdapter(),
    record,
    constitution: () => defaultConstitution(),
    today: () => "2026-12-02",
    ...(paced ? { onState: async () => { await sleep(STATE_MS); } } : {}),
  });
  return { record, session };
}

const fmt = (ms) => `${(ms / 1000).toFixed(1)}s`;

// ---- engine-only (no pacing) ----
{
  const { session } = makeSession(false);
  const t0 = performance.now();
  session.add(product("Ridgeline Boots"));
  session.add(product("Merino Base Layer"));
  const b1 = await session.checkPromo("sc_8841");
  session.clearCart();
  session.add(product("Smart Thermostat"));
  const b2 = await session.checkPromo("sc_7710");
  const engineMs = performance.now() - t0;
  console.log(`engine only (no pacing): ${fmt(engineMs)} — beat1 ${b1.outcome.status}, beat2 ${b2.outcome.status}`);
}

// ---- full demo at Auto pacing, one shared record (as presented) ----
{
  const { record, session } = makeSession(true);
  let t = performance.now();
  session.add(product("Ridgeline Boots"));
  session.add(product("Merino Base Layer"));
  const b1 = await session.checkPromo("sc_8841");
  const beat1Ms = performance.now() - t;
  console.log(`beat 1 (happy path, staged, total $${(session.totalCents() / 100).toFixed(2)}): ${fmt(beat1Ms)}`);

  session.clearCart();
  t = performance.now();
  session.add(product("Smart Thermostat"));
  const b2 = await session.checkPromo("sc_7710");
  const beat2Ms = performance.now() - t;
  console.log(`beat 2 (refused, ${b2.outcome.status}): ${fmt(beat2Ms)}`);

  t = performance.now();
  for (const _ of record.entries()) await sleep(REPLAY_MS);
  const beat3Ms = performance.now() - t;
  console.log(`beat 3 (replay, ${record.size} entries): ${fmt(beat3Ms)}`);

  console.log(`TOTAL mechanical (paced): ${fmt(beat1Ms + beat2Ms + beat3Ms)} of the 300s budget`);
}
