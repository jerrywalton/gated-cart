// THE SIMPLYCODES SIMULATOR — a standalone HTTP service that simulates
// the Product.ai / Axioms.ai SimplyCodes Verified Deals endpoint so the
// Gated Cart demo can exercise a real call path over the wire while
// Explorer approval is still pending.
//
// Wire shape mirrors the live server as mapped in the project dossier
// (§1.2, §1.5): Streamable HTTP, POST JSON-RPC to /mcp/deals, an
// `initialize` handshake (protocol 2025-06-18) that issues an
// `mcp-session-id` header, then `tools/list` and `tools/call`. Tool
// results answer HTTP 200 with the payload as JSON text content;
// refusals ride as tool results with isError true and the published
// machine-readable reason — the same contract the live server documents.
//
// The tool behavior is served by the canned dataset (src/data/canned.ts)
// through the CannedDealsAdapter: the simulator's "SimplyCodes" holds
// exactly the demo's fabricated merchants and offers, so the three beats
// behave identically to the in-process canned path. Explorer semantics
// hold on the wire: serving_mode "reveal", offers carry a reveal_url and
// never a literal code, resolve_checkout's price is always null.
//
// What the simulator does NOT simulate: authentication and session
// enforcement. The live server approves developers by hand and keys
// every call; this service accepts any session id it issued (and does
// not reject calls that arrive without one). It is a local stand-in for
// the call path, not a mock of their access control, and its responses
// say "simulator" wherever the live server's provenance would matter.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { CannedDealsAdapter } from "../src/adapters/cannedDeals.js";
import { isRefusal } from "../src/domain/mcp.js";
export const SIMULATOR_PORT = 8378;
export const MCP_PATH = "/mcp/deals";
const PROTOCOL_VERSION = "2025-06-18";
const TOOL_NAMES = [
    "axioms_resolve_checkout",
    "verify_promo_code",
    "get_merchant_codes",
    "get_merchant_verification",
    "report_code_outcome",
];
const TOOL_DESCRIPTIONS = {
    axioms_resolve_checkout: "Hand a shopper's merchant question to SimplyCodes and get its verified answer plus a checkout link. (Simulator: served from the local fabricated dataset.)",
    verify_promo_code: "Check whether one promo code works at a merchant right now and get the dated verdict. (Simulator.)",
    get_merchant_codes: "Get the codes SimplyCodes has verified at one merchant, ranked by success rate. Explorer tier: reveal_url only, never a literal code. (Simulator.)",
    get_merchant_verification: "Get one merchant's verification record, without any codes. (Simulator.)",
    report_code_outcome: "Report what happened when a shopper used a served code. The only write tool. (Simulator: recorded locally, nothing leaves this machine.)",
};
function cors(res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "content-type, mcp-session-id");
    res.setHeader("Access-Control-Expose-Headers", "mcp-session-id");
}
function sendJson(res, status, body) {
    cors(res);
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
}
function rpcResult(res, id, result) {
    sendJson(res, 200, { jsonrpc: "2.0", id, result });
}
function rpcError(res, id, code, message) {
    sendJson(res, 200, { jsonrpc: "2.0", id, error: { code, message } });
}
function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on("data", (chunk) => {
            size += chunk.length;
            if (size > 1_000_000) {
                reject(new Error("request body too large"));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        req.on("error", reject);
    });
}
function strArg(args, key) {
    const v = args[key];
    return typeof v === "string" ? v : "";
}
function numArg(args, key) {
    const v = args[key];
    return typeof v === "number" ? v : undefined;
}
function optStrArg(args, key) {
    const v = args[key];
    return typeof v === "string" ? v : undefined;
}
/**
 * Run one tool against the simulator's dataset and shape the payload the
 * way the server boundary owns it: refusal prose names the simulator
 * (the canned adapter's prose names the canned pass), and the outcome
 * report's standing note states plainly that no live server was reached.
 */
async function callTool(deals, name, args) {
    let payload;
    const limit = numArg(args, "limit");
    switch (name) {
        case "axioms_resolve_checkout": {
            const sku = optStrArg(args, "sku");
            payload = await deals.axioms_resolve_checkout({
                merchant: strArg(args, "merchant"),
                ...(limit !== undefined ? { limit } : {}),
                ...(sku !== undefined ? { sku } : {}),
            });
            break;
        }
        case "verify_promo_code":
            payload = await deals.verify_promo_code({
                merchant: strArg(args, "merchant"),
                promo_code: strArg(args, "promo_code"),
            });
            break;
        case "get_merchant_codes":
            payload = await deals.get_merchant_codes({
                merchant: strArg(args, "merchant"),
                ...(limit !== undefined ? { limit } : {}),
            });
            break;
        case "get_merchant_verification":
            payload = await deals.get_merchant_verification({ merchant: strArg(args, "merchant") });
            break;
        case "report_code_outcome": {
            const outcomeRaw = strArg(args, "outcome");
            const outcome = (["worked", "failed", "expired", "not_applicable"].includes(outcomeRaw)
                ? outcomeRaw
                : "worked");
            const issue = optStrArg(args, "issue");
            const orderValue = numArg(args, "order_value_cents");
            const discountValue = numArg(args, "discount_value_cents");
            const notes = optStrArg(args, "notes");
            const result = await deals.report_code_outcome({
                merchant: strArg(args, "merchant"),
                code_ref: strArg(args, "code_ref"),
                outcome,
                ...(issue !== undefined ? { issue } : {}),
                ...(orderValue !== undefined ? { order_value_cents: orderValue } : {}),
                ...(discountValue !== undefined ? { discount_value_cents: discountValue } : {}),
                ...(notes !== undefined ? { notes } : {}),
            });
            payload = isRefusal(result)
                ? result
                : {
                    ...result,
                    standing_note: "Simulator: outcome recorded by the local SimplyCodes simulator; no live server was contacted. On the live server, reports are the data payment that keeps free access open, and they never raise your cap.",
                };
            break;
        }
        default:
            return null;
    }
    if (isRefusal(payload)) {
        const refusal = payload;
        if (refusal.reason === "merchant_not_found") {
            return {
                payload: {
                    ...refusal,
                    message: `No merchant matches "${strArg(args, "merchant")}" in the simulator's catalogue. (Simulated SimplyCodes refusal: merchant_not_found.)`,
                },
                isError: true,
            };
        }
        return { payload, isError: true };
    }
    return { payload, isError: false };
}
async function handleRpc(deals, req, res) {
    let parsed;
    try {
        parsed = JSON.parse(await readBody(req));
    }
    catch {
        sendJson(res, 400, {
            jsonrpc: "2.0",
            id: null,
            error: { code: -32700, message: "Parse error: body is not valid JSON." },
        });
        return;
    }
    const id = parsed.id ?? null;
    const method = parsed.method ?? "";
    // Notifications carry no id and expect no result body (202, empty).
    if (parsed.id === undefined || parsed.id === null) {
        if (method === "notifications/initialized" || method.startsWith("notifications/")) {
            cors(res);
            res.writeHead(202);
            res.end();
            return;
        }
    }
    switch (method) {
        case "initialize": {
            const sessionId = `sim-${randomUUID()}`;
            cors(res);
            res.setHeader("mcp-session-id", sessionId);
            res.writeHead(200, { "content-type": "application/json" });
            res.end(JSON.stringify({
                jsonrpc: "2.0",
                id,
                result: {
                    protocolVersion: PROTOCOL_VERSION,
                    capabilities: { tools: {} },
                    serverInfo: { name: "simplycodes-deals-simulator", version: "0.1.0" },
                    instructions: "LOCAL SIMULATOR of the SimplyCodes Verified Deals endpoint (Product.ai / Axioms.ai). Fabricated demo data; not the live MCP.",
                },
            }));
            return;
        }
        case "ping":
            rpcResult(res, id, {});
            return;
        case "tools/list":
            rpcResult(res, id, {
                tools: TOOL_NAMES.map((name) => ({
                    name,
                    description: TOOL_DESCRIPTIONS[name],
                    inputSchema: { type: "object", properties: {}, additionalProperties: true },
                })),
            });
            return;
        case "tools/call": {
            const params = parsed.params ?? {};
            const name = typeof params["name"] === "string" ? params["name"] : "";
            const args = typeof params["arguments"] === "object" && params["arguments"] !== null
                ? params["arguments"]
                : {};
            const outcome = await callTool(deals, name, args);
            if (!outcome) {
                rpcError(res, id, -32602, `Unknown tool: ${name || "(unnamed)"}`);
                return;
            }
            rpcResult(res, id, {
                content: [{ type: "text", text: JSON.stringify(outcome.payload) }],
                isError: outcome.isError,
            });
            return;
        }
        default:
            rpcError(res, id, -32601, `Method not found: ${method}`);
    }
}
/**
 * Build the simulator service. The returned server is not listening yet;
 * `main.ts` binds it to SIMULATOR_PORT for the demo, and the tests bind
 * it to an ephemeral port in-process.
 */
export function createSimulatorServer() {
    const deals = new CannedDealsAdapter();
    return createServer((req, res) => {
        void (async () => {
            try {
                if (req.method === "OPTIONS") {
                    cors(res);
                    res.writeHead(204);
                    res.end();
                    return;
                }
                const url = new URL(req.url ?? "/", "http://localhost");
                if (req.method === "GET" && url.pathname === "/") {
                    cors(res);
                    res.writeHead(200, { "content-type": "text/plain" });
                    res.end([
                        "SimplyCodes Verified Deals — LOCAL SIMULATOR (Product.ai / Axioms.ai).",
                        "Fabricated demo data. Not the live MCP; no key, no live call.",
                        `MCP endpoint: POST ${MCP_PATH} (Streamable HTTP, JSON-RPC).`,
                        "Tools: " + TOOL_NAMES.join(", "),
                        "",
                    ].join("\n"));
                    return;
                }
                if (req.method === "POST" && url.pathname === MCP_PATH) {
                    await handleRpc(deals, req, res);
                    return;
                }
                sendJson(res, 404, { error: `No route for ${req.method} ${url.pathname}. The MCP endpoint is POST ${MCP_PATH}.` });
            }
            catch (err) {
                sendJson(res, 500, { error: `Simulator failure: ${err instanceof Error ? err.message : String(err)}` });
            }
        })();
    });
}
