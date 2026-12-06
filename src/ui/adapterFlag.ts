// The on-screen deal-data flag, derived from the adapter instance that
// is actually wired at the composition root. The flag is honest by
// construction: it names the canned adapter only when the canned
// adapter is wired, the simulator API when the simulator adapter is
// wired, and the live MCP only for any other (live) adapter.

import { CannedDealsAdapter } from "../adapters/cannedDeals.js";
import { SimulatorDealsAdapter } from "../adapters/simulatorDeals.js";
import type { DealsPort } from "../ports/dealsPort.js";

export function adapterFlag(adapter: DealsPort): string {
  if (adapter instanceof SimulatorDealsAdapter) {
    return `DEAL DATA: SIMULATOR API (${adapter.endpoint}) — SIMULATED PRODUCT.AI / SIMPLYCODES, NOT THE LIVE MCP`;
  }
  if (adapter instanceof CannedDealsAdapter) {
    return "DEAL DATA: CANNED ADAPTER (OFFLINE FALLBACK) — NO LIVE MCP CONNECTION";
  }
  return "DEAL DATA: LIVE MCP";
}

/**
 * Adapter selection at the composition root. Default: the canned
 * adapter (offline fallback). `?adapter=simulator` on the page URL wires
 * the local simulator API instead, with `&simulator=<base-url>` to point
 * it somewhere other than http://localhost:8378. The live Explorer
 * adapter takes this same slot when approval lands (swap as available).
 */
export function selectAdapter(): DealsPort {
  const params = new URLSearchParams(window.location.search);
  if (params.get("adapter") === "simulator") {
    return new SimulatorDealsAdapter(params.get("simulator") ?? undefined);
  }
  return new CannedDealsAdapter();
}
