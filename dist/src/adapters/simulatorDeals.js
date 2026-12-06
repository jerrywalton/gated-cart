// SimulatorDealsAdapter: the DealsPort implemented as a real MCP client
// talking over HTTP to the local SimplyCodes simulator (app/simulator),
// which simulates the Product.ai / Axioms.ai deals endpoint while
// Explorer approval is pending. The call path is the live one —
// Streamable HTTP, JSON-RPC initialize handshake, mcp-session-id header,
// tools/call — only the server at the other end is ours.
//
// Payloads pass through unchanged: Explorer semantics are the server's
// to enforce (reveal_url only, never a literal code; price always null),
// and this adapter neither invents nor rewrites a verdict. A transport
// failure (simulator down, timeout, malformed answer) is reported as a
// `retrieval_failure` refusal — a published reason — never thrown and
// never retried into a different answer.
const PROTOCOL_VERSION = "2025-06-18";
const DEFAULT_BASE_URL = "http://localhost:8378";
const REQUEST_TIMEOUT_MS = 5000;
export class SimulatorDealsAdapter {
    /** The MCP endpoint this adapter calls, e.g. http://localhost:8378/mcp/deals. */
    endpoint;
    baseUrl;
    session = null;
    nextId = 1;
    constructor(baseUrl = DEFAULT_BASE_URL) {
        this.baseUrl = baseUrl.replace(/\/+$/, "");
        this.endpoint = `${this.baseUrl}/mcp/deals`;
    }
    retrievalFailure(detail) {
        return {
            isError: true,
            reason: "retrieval_failure",
            message: `Simulator call failed at ${this.endpoint}: ${detail}. Start the simulator with \`npm run simulator\`; the refusal stands and is not retried into a different answer.`,
        };
    }
    async post(body, sessionId) {
        return fetch(this.endpoint, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                accept: "application/json, text/event-stream",
                ...(sessionId ? { "mcp-session-id": sessionId } : {}),
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
    }
    /** The MCP handshake: initialize, then notifications/initialized. Runs once, lazily. */
    ensureSession() {
        if (!this.session) {
            this.session = (async () => {
                const res = await this.post({
                    jsonrpc: "2.0",
                    id: this.nextId++,
                    method: "initialize",
                    params: {
                        protocolVersion: PROTOCOL_VERSION,
                        capabilities: {},
                        clientInfo: { name: "gated-cart", version: "0.1.0" },
                    },
                });
                if (!res.ok)
                    throw new Error(`initialize answered HTTP ${res.status}`);
                const sessionId = res.headers.get("mcp-session-id");
                await res.json().catch(() => null); // drain the handshake result
                await this.post({ jsonrpc: "2.0", method: "notifications/initialized" }, sessionId).catch(() => undefined);
                return sessionId;
            })();
        }
        return this.session;
    }
    async callTool(name, args) {
        let response;
        let rpc;
        try {
            const sessionId = await this.ensureSession();
            response = await this.post({ jsonrpc: "2.0", id: this.nextId++, method: "tools/call", params: { name, arguments: args } }, sessionId);
            if (!response.ok)
                return this.retrievalFailure(`tools/call answered HTTP ${response.status}`);
            rpc = (await response.json());
        }
        catch (err) {
            // Transport failure: drop the session so the next call re-handshakes,
            // and report the published refusal rather than throwing.
            this.session = null;
            return this.retrievalFailure(err instanceof Error ? err.message : String(err));
        }
        if (rpc.error) {
            return this.retrievalFailure(`JSON-RPC error ${rpc.error.code}: ${rpc.error.message}`);
        }
        const text = rpc.result?.content?.find((c) => c.type === "text")?.text;
        if (typeof text !== "string") {
            return this.retrievalFailure("the answer carried no text content to read");
        }
        try {
            return JSON.parse(text);
        }
        catch {
            return this.retrievalFailure("the answer's content was not valid JSON");
        }
    }
    axioms_resolve_checkout(args) {
        return this.callTool("axioms_resolve_checkout", args);
    }
    verify_promo_code(args) {
        return this.callTool("verify_promo_code", args);
    }
    get_merchant_codes(args) {
        return this.callTool("get_merchant_codes", args);
    }
    get_merchant_verification(args) {
        return this.callTool("get_merchant_verification", args);
    }
    report_code_outcome(args) {
        return this.callTool("report_code_outcome", args);
    }
}
