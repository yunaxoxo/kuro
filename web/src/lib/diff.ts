import type { ExecutionTrace } from "../trace/types";

/** What a run totalled: the cost model's last cumulative reading and how many memory cells it wrote. */
function totals(trace: ExecutionTrace) {
  const gas = trace.steps[trace.steps.length - 1]?.gas;
  return {
    ops: gas ? gas.alu + gas.branch : null,
    mem: gas ? gas.load + gas.store : null,
    writes: trace.steps.reduce((n, s) => n + s.mutated_indices.length, 0),
    steps: trace.steps.length,
  };
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "±0");

/** One plain line comparing a run with the one before it, or null when nothing differs. Gas parts need both runs instrumented. */
export function describeDiff(before: ExecutionTrace, after: ExecutionTrace): string | null {
  const a = totals(before);
  const b = totals(after);
  const parts: string[] = [];
  if (a.ops !== null && b.ops !== null && a.mem !== null && b.mem !== null) {
    if (a.ops !== b.ops) parts.push(`${signed(b.ops - a.ops)} ops`);
    if (a.mem !== b.mem) parts.push(`${signed(b.mem - a.mem)} mem`);
  }
  if (a.writes !== b.writes) parts.push(`${signed(b.writes - a.writes)} writes`);
  if (a.steps !== b.steps) parts.push(`${signed(b.steps - a.steps)} steps`);
  return parts.length ? parts.join(" · ") : null;
}
