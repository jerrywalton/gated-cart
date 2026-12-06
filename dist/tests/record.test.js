import assert from "node:assert/strict";
import { test } from "node:test";
import { RunRecord } from "../src/core/record.js";
test("record appends with increasing sequence numbers and replays in order", () => {
    const record = new RunRecord();
    record.append({ at: "2026-11-26T10:00:00Z", state: "perceive", kind: "perceived", message: "first" });
    record.append({ at: "2026-11-26T10:00:01Z", state: "gate", kind: "gate_allow", message: "second" });
    record.append({ at: "2026-11-26T10:00:02Z", state: "act", kind: "acted", message: "third" });
    assert.equal(record.size, 3);
    const entries = record.entries();
    assert.deepEqual(entries.map((e) => e.seq), [1, 2, 3]);
    const lines = record.replay();
    assert.equal(lines.length, 3);
    assert.match(lines[0], /#1 \[PERCEIVE\] perceived — first/);
    assert.match(lines[1], /#2 \[GATE\] gate_allow — second/);
    assert.match(lines[2], /#3 \[ACT\] acted — third/);
});
test("record entries are frozen: the ledger cannot be edited after the fact", () => {
    const record = new RunRecord();
    const entry = record.append({
        at: "2026-11-26T10:00:00Z",
        state: "gate",
        kind: "gate_refuse",
        message: "refused",
    });
    assert.throws(() => {
        entry.message = "rewritten";
    }, TypeError);
    assert.equal(record.entries()[0].message, "refused");
});
test("entries() hands out a copy: callers cannot append by the back door", () => {
    const record = new RunRecord();
    record.append({ at: "2026-11-26T10:00:00Z", state: "record", kind: "run_summary", message: "only" });
    const copy = record.entries();
    copy.push({ seq: 99 });
    assert.equal(record.size, 1);
});
