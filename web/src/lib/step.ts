import type { TraceStep } from "../trace/types";

/** 0x0000 to 0x0008: heap pointer, reserved word, first array length. */
export const RESERVED_CELLS = 3;

/** A few words that say what a step did, e.g. `Swap [1] ↔ [2]`. */
export function stepLabel(step: TraceStep): string {
  const data = step.mutated_indices.filter((i) => i >= RESERVED_CELLS).map((i) => i - RESERVED_CELLS);
  if (data.length === 2) return `Swap [${data[0]}] ↔ [${data[1]}]`;
  if (data.length === 1) return `Store [${data[0]}] = ${step.memory_i32[data[0] + RESERVED_CELLS]}`;
  if (data.length > 2) return `Write ×${data.length}`;
  const alloc = /^call alloc\((.*)\)$/.exec(step.op);
  if (alloc) return `Alloc ${alloc[1]}`;
  const print = /^call print\w*\((.*)\)$/.exec(step.op);
  if (print) return `Print ${print[1]}`;
  const ret = /^return(?: (.*))?$/.exec(step.op);
  if (ret) return ret[1] ? `Return ${ret[1]}` : "Return";
  if (step.op === "call main") return "Start";
  return step.op;
}

/**
 * First data cell of the window a large heap draws, `span` cells wide. The window
 * stays put while the step's first data write is inside it, and otherwise moves so
 * that write sits a quarter of the way in. Always within the heap.
 */
export function windowStart(length: number, mutated: number[], start: number, span: number): number {
  const write = mutated.find((i) => i >= RESERVED_CELLS);
  const next = write !== undefined && (write < start || write >= start + span) ? write - Math.floor(span / 4) : start;
  return Math.max(RESERVED_CELLS, Math.min(next, length - span));
}
