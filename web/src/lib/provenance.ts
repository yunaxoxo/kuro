import type { TraceStep } from "../trace/types";

export interface Writer {
  /** 1-based step that last wrote the cell. */
  step: number;
  /** Source line of that step; 0 when unknown. */
  line: number;
}

/** For each memory cell, the 0-based steps that wrote it, in order. Built once per trace. */
export function writeHistory(steps: TraceStep[]): Map<number, number[]> {
  const history = new Map<number, number[]>();
  steps.forEach((step, k) => {
    for (const cell of step.mutated_indices) {
      const list = history.get(cell);
      if (list) list.push(k);
      else history.set(cell, [k]);
    }
  });
  return history;
}

/** Which step and line last wrote `cell` at or before step `upTo`. */
export function lastWriter(history: Map<number, number[]>, steps: TraceStep[], cell: number, upTo: number): Writer | undefined {
  const list = history.get(cell);
  if (!list || list[0] > upTo) return undefined;
  // The last write at or before upTo: binary search, since a playing run asks on every step.
  let lo = 0;
  let hi = list.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (list[mid] <= upTo) lo = mid;
    else hi = mid - 1;
  }
  const k = list[lo];
  return { step: k + 1, line: steps[k]?.pc ?? 0 };
}
