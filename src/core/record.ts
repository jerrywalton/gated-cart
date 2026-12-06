// THE RECORD. Append-only. Entries are frozen as they land; there is
// no edit and no delete. Replay reads the run back in order — the
// demo's closing beat and the audit trail are the same object.

export type RecordKind =
  | "perceived"
  | "proposed"
  | "gate_allow"
  | "gate_refuse"
  | "gate_hold"
  | "approval_granted"
  | "approval_declined"
  | "acted"
  | "reported"
  | "refused_upstream"
  | "run_summary";

export interface RecordEntry {
  seq: number;
  at: string; // ISO timestamp
  state: "perceive" | "propose" | "gate" | "act" | "record" | "repeat";
  kind: RecordKind;
  message: string;
}

export class RunRecord {
  private readonly list: RecordEntry[] = [];

  append(entry: Omit<RecordEntry, "seq">): RecordEntry {
    const full: RecordEntry = { ...entry, seq: this.list.length + 1 };
    this.list.push(Object.freeze(full));
    return full;
  }

  /** All entries, in order. The array is a copy; the entries are frozen. */
  entries(): readonly RecordEntry[] {
    return [...this.list];
  }

  get size(): number {
    return this.list.length;
  }

  /** Replay: one human-readable line per entry, in run order. */
  replay(): string[] {
    return this.list.map(
      (e) => `#${e.seq} [${e.state.toUpperCase()}] ${e.kind} — ${e.message}`,
    );
  }
}
