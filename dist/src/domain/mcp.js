// Domain types mirroring the SimplyCodes MCP contract as mapped in
// DOSSIER-AXIOMS-SIMPLYCODES-MCP.md §1.5. Names, enum values, and field
// names follow the published tools.json catalog. This file is pure types:
// no I/O, no behavior.
export function isRefusal(r) {
    return typeof r === "object" && r !== null && "isError" in r && r.isError === true;
}
