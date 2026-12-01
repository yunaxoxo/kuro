// Run with `npm test`. Node runs the TypeScript directly; no test framework is installed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { describeDiff } from "../src/lib/diff.ts";
import { disassemble } from "../src/lib/disasm.ts";
import { lastWriter, writeHistory } from "../src/lib/provenance.ts";
import { windowStart } from "../src/lib/step.ts";
import type { ExecutionTrace, TraceStep } from "../src/trace/types.ts";

const fixture = (name: string): ExecutionTrace => JSON.parse(readFileSync(new URL(`../src/trace/fixtures/${name}.json`, import.meta.url), "utf8"));
const source = (name: string) => readFileSync(new URL(`../../examples/${name}.kr`, import.meta.url), "utf8");

for (const name of ["fibonacci", "array_sum", "bubble_sort"]) {
  test(`disassembles the recorded ${name} module without a decode error`, () => {
    const dis = disassemble(Uint8Array.from(fixture(name).wasm_bytes));
    assert.equal(dis.error, undefined);
    // Every user function plus `alloc` has a body.
    const userFunctions = source(name).match(/^fn /gm)?.length ?? 0;
    assert.equal(dis.functions.length, userFunctions + 1);
    assert.ok(dis.functions.every((f) => !f.error && f.instrs.length > 0));
  });
}

test("reports where a truncated module stops decoding", () => {
  const bytes = Uint8Array.from(fixture("fibonacci").wasm_bytes).slice(0, 20);
  assert.ok(disassemble(bytes).error);
});

const step = (pc: number, mutated: number[]): TraceStep => ({ step_index: 0, pc, op: "", narration: "", memory_i32: [], mutated_indices: mutated });

test("names the last write at or before the current step", () => {
  const steps = [step(3, [0]), step(5, [3]), step(0, []), step(7, [3, 4])];
  const history = writeHistory(steps);
  assert.equal(lastWriter(history, steps, 3, 0), undefined);
  assert.deepEqual(lastWriter(history, steps, 3, 2), { step: 2, line: 5 });
  assert.deepEqual(lastWriter(history, steps, 3, 3), { step: 4, line: 7 });
  assert.deepEqual(lastWriter(history, steps, 0, 3), { step: 1, line: 3 });
  assert.equal(lastWriter(history, steps, 9, 3), undefined);
});

test("compares two runs and stays silent when nothing differs", () => {
  const run = fixture("bubble_sort");
  assert.equal(describeDiff(run, run), null);
  const shorter = { ...run, steps: run.steps.slice(0, -1) };
  assert.match(describeDiff(run, shorter) ?? "", /−1 steps/);
});

test("the memory window follows writes and stays inside the heap", () => {
  const span = 253;
  assert.equal(windowStart(10000, [], 3, span), 3); // no write: stay
  assert.equal(windowStart(10000, [0, 100], 3, span), 3); // write inside the window: stay
  assert.equal(windowStart(10000, [5000], 3, span), 5000 - 63); // outside: a quarter in
  assert.equal(windowStart(10000, [9999], 3, span), 10000 - span); // clamped at the end
  assert.equal(windowStart(10000, [10], 5000, span), 3); // back down, clamped at the header
});
