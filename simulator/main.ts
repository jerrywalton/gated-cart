// Entry point for the SimplyCodes simulator service.
//   npm run build && npm run simulator        (or: npm run simulator — it builds first)
// Listens on SIMULATOR_PORT, default 8378. The Gated Cart pages wire it
// with ?adapter=simulator on the page URL.

import { createSimulatorServer, MCP_PATH, SIMULATOR_PORT } from "./server.js";

const port = Number(process.env["SIMULATOR_PORT"] ?? SIMULATOR_PORT);
const server = createSimulatorServer();
server.listen(port, () => {
  console.log(
    `SimplyCodes simulator (Product.ai / Axioms.ai deals endpoint, SIMULATED — fabricated data, not the live MCP)\n` +
      `  MCP endpoint: http://localhost:${port}${MCP_PATH}\n` +
      `  Demo wiring:  open the storefront with ?adapter=simulator`,
  );
});
