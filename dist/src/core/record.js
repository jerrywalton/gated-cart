// THE RECORD. Append-only. Entries are frozen as they land; there is
// no edit and no delete. Replay reads the run back in order — the
// demo's closing beat and the audit trail are the same object.
export class RunRecord {
    list = [];
    append(entry) {
        const full = { ...entry, seq: this.list.length + 1 };
        this.list.push(Object.freeze(full));
        return full;
    }
    /** All entries, in order. The array is a copy; the entries are frozen. */
    entries() {
        return [...this.list];
    }
    get size() {
        return this.list.length;
    }
    /** Replay: one human-readable line per entry, in run order. */
    replay() {
        return this.list.map((e) => `#${e.seq} [${e.state.toUpperCase()}] ${e.kind} — ${e.message}`);
    }
}
