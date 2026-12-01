/** Messages from the execution worker to the main thread. */
export type WorkerMessage =
  | { type: "print"; text: string }
  | { type: "snapshot"; label: string; cells: Int32Array }
  | { type: "done"; returned: number | null; trap: string | null; dropped: number };
