# The Gated Cart — app

A SimplyCodes MCP shopping client governed by a declared constitution, built as an
MCP agent: it connects out to the SimplyCodes MCP as a client, shops under the user's
constitution, and the gate lives in the agent's harness.

**Status (Nov 26, 2026): skeleton on canned data.** No live MCP connection exists in
this pass — Explorer access is unconfirmed, so the only adapter is a canned one shaped
exactly on the published tool contract (project dossier §1.5). The on-screen flag says
so, and the record says so.

**Storefront added Dec 2, 2026 (Jerry's ruling: build before the Dec 3 freeze).**
`storefront.html` is our own shop — shelf, cart, promo-code entry — wired to the same
harness through `src/core/storefrontSession.ts`: a promo check verifies the shopper's
code through the DealsPort, then the Harness runs the Gate against the constitution.
The three beats run end to end on the storefront (happy path $253.99 → $190.50; the
40% camera bundle refused as `disallowed_class`; record replay). The canned adapter
stays the offline fallback and flags itself on screen; the live adapter still swaps
in behind the same port, unchanged.

**Simulator API added Dec 2, 2026 (Jerry's direction: "an API to call to simulate
call to product.ai").** `simulator/` is a standalone HTTP service that simulates the
SimplyCodes Verified Deals endpoint with the real wire shape — Streamable HTTP,
JSON-RPC `initialize` handshake (protocol 2025-06-18, `mcp-session-id` header),
`tools/list`, `tools/call` — serving the same fabricated dataset as the canned
adapter, so the demo exercises a genuine call path over the wire while Explorer
approval is pending. `SimulatorDealsAdapter` is the MCP client behind the same
DealsPort. The composition root (both pages) selects the adapter by URL: canned by
default, `?adapter=simulator` for the simulator (add `&simulator=<base-url>` to
point it elsewhere). The on-screen flag names the adapter actually wired —
canned, simulator, or live — and says SIMULATOR when the simulator is wired.
Explorer semantics hold on the wire: reveal-only, never a literal code, `price`
always null; Beat 2's refusal still comes from the Gate, not the simulator. The
simulator does not simulate their access control (no key, no session enforcement);
it is a stand-in for the call path, and its responses say so.

## Run it

```sh
npm install
npm run build     # tsc → dist/
npm run serve     # http://localhost:8377/ — storefront at /storefront.html
npm test          # 36 tests: gate rules, record, harness, storefront + simulator over HTTP
npm run typecheck
node scripts/time-demo.mjs   # demo timing pass (after build)
```

## Run it against the simulator API

```sh
npm run simulator   # builds, then serves the simulator on http://localhost:8378
                    # (port override: SIMULATOR_PORT=8399 npm run simulator)
npm run serve       # second terminal: the pages on http://localhost:8377/
# Then open the storefront wired to the simulator:
#   http://localhost:8377/storefront.html?adapter=simulator
# The harness page takes the same parameter: /index.html?adapter=simulator
# No parameter = the canned adapter (offline fallback). The flag at the top
# of either page names which adapter is wired.
```

## Layout (CLEAN Architecture; dependencies point inward)

- `src/domain/` — pure types and rules data: the MCP envelope as published
  (`mcp.ts`), the Constitution (`constitution.ts`), the shopper's list and the
  proposed cart (`cart.ts`). No I/O anywhere in this layer.
- `src/ports/` — `DealsPort`: the five deals tools as an interface
  (`axioms_resolve_checkout`, `verify_promo_code`, `get_merchant_codes`,
  `get_merchant_verification`, `report_code_outcome`).
- `src/adapters/` — `CannedDealsAdapter` (in-process fabricated data; the offline
  fallback) and `SimulatorDealsAdapter` (a real MCP client over HTTP to the local
  simulator service). The live MCP client lands here on Dec 6 behind the same port;
  nothing above this layer changes.
- `simulator/` — the standalone SimplyCodes simulator service (`server.ts` builds
  it, `main.ts` binds it to port 8378): MCP Streamable HTTP at `POST /mcp/deals`,
  the five deals tools served from the canned dataset, Explorer semantics on the
  wire. Outside `src/` because it is a separate process — the thing on the other
  end of the call, not part of the client.
- `src/core/` — the harness: `gate.ts` (enforces the constitution; refuses with the
  rule and the reason; never redesigns), `record.ts` (append-only, frozen entries,
  replay), `harness.ts` (the PPGARR spine — every run passes Perceive → Propose →
  Gate → Act → Record → Repeat; no effect bypasses the Gate).
- `src/core/storefrontSession.ts` — the storefront's application layer: owns the
  shopper's proposed cart, verifies promo codes through the port, and hands checks
  to the Harness. Clearing the cart never clears the Record.
- `src/ui/` — the demo faces: `main.ts` (the harness view, `index.html`) and
  `storefront.ts` (our shop, `storefront.html`). Both render the engine visual
  (six states, distinct colors, only the active state lit, step-through control),
  the user-only constitution editor, the proposed cart, and the record replay.
  Presentation only. `adapterFlag.ts` is the composition-root helper both pages
  share: it selects the adapter (canned / simulator / live slot) and derives the
  on-screen flag from the instance actually wired.
- `src/data/canned.ts` — fabricated merchants and offers shaped on the envelope,
  labeled canned. Explorer semantics honored: reveal-only, `price` always null,
  upstream offer order preserved.
- `src/data/storefront.ts` — our shop's shelf: the products the storefront sells,
  priced as the shopper's own prices in harness terms.

## Rules the build keeps

- **Cart-respect:** the merchant's cart stays the merchant's. The agent stages offers
  beside it and never modifies it.
- **The Gate refuses; it never redesigns.** A refused proposal returns refused, with
  its rule, on the record.
- **Silence is NO.** Ungranted merchants, uncleared classes, and unanswered approval
  holds all resolve to no.
- **Prices are the shopper's own.** The MCP serves none; the UI and the record say so.
- **Attribution survives.** Reveal and store links are relayed unchanged; SimplyCodes
  is cited with the verification date.

Demo script: `../DEMO-SCRIPT.md`. Strategy and dossier: project folder, one level up.
