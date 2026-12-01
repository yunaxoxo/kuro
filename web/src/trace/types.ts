/**
 * The execution-trace contract between the Rust compiler / WASM runner and the
 * workbench. Mirrors `compiler/src/trace.rs` field for field; changing one
 * means changing the other.
 */

export type TraceMode = "live" | "mock";

export interface Diagnostic {
  /** 1-based; 0 when the host cannot place it (a runtime trap, a timeout, a stage that stopped). */
  line: number;
  col: number;
  severity: "error" | "warning";
  message: string;
}

export interface TraceToken {
  /** Variant name of the token kind, e.g. "Ident", "Arrow". */
  kind: string;
  /** Exact source text of the token. */
  lexeme: string;
  line: number;
  col: number;
}

export interface TraceStep {
  step_index: number;
  /** Source line (1-based) the step is attributed to; 0 when unknown. */
  pc: number;
  op: string;
  /** One plain-English sentence describing what changed. */
  narration: string;
  /** Used prefix of linear memory as little-endian i32 cells. */
  memory_i32: number[];
  /** Indices into `memory_i32` whose value differs from the previous step. */
  mutated_indices: number[];
  /** Instrumented runs only: the call stack at this step, outermost first, e.g. ["main", "fib(3)"]. */
  call_stack?: string[];
  /** Instrumented runs only: operations executed up to and including this step. */
  gas?: Gas;
}

export interface Gas {
  alu: number;
  load: number;
  store: number;
  branch: number;
}

export interface ExecutionTrace {
  mode: TraceMode;
  stdout: string;
  diagnostics: Diagnostic[];
  tokens: TraceToken[];
  ast_json: unknown;
  wasm_bytes: number[];
  steps: TraceStep[];
  /** Static proof (`kuro.bounds`): present only once the analysis exists; shown only when present. */
  bounds?: Bounds;
}

export interface Bounds {
  max_gas_cycles: number;
  peak_heap_bytes: number;
  is_provably_bounded: boolean;
}

/** Why the workbench shows what it shows. */
export interface RunOutcome {
  trace: ExecutionTrace;
  /** One plain sentence explaining the mode; null when everything ran live. */
  note: string | null;
}
