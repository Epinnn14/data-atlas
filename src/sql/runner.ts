// The page's handle on DuckDB: started on first use (about 8 MB, then cached), one run at a time, a
// time limit, and a fresh database after a stop or a time-out.
import { useSyncExternalStore } from "react";
import type { AsyncDuckDB } from "@duckdb/duckdb-wasm";
import wasmUrl from "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url";
import workerUrl from "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url";
import { compare, loadSample, runSql, type Check, type Query, type RunOutput } from "./core.ts";
import { DATA_URLS } from "./data.ts";

export type SqlStatus = "idle" | "loading" | "ready" | "running" | "failed";
const LIMIT_MS = 20_000;

let status: SqlStatus = "idle";
let failure = "";
const listeners = new Set<() => void>();
function setStatus(s: SqlStatus, why = "") { status = s; failure = why; listeners.forEach((l) => l()); }

let started: Promise<{ db: AsyncDuckDB; q: Query }> | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function boot() {
  const duckdb = await import("@duckdb/duckdb-wasm");
  const worker = new Worker(workerUrl);
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
  await db.instantiate(wasmUrl);
  const conn = await db.connect();
  const q: Query = (sql) => conn.query(sql);
  await loadSample(q, async (name) => {
    const text = await fetch(DATA_URLS[name]).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.text(); });
    await db.registerFileText(name, text);
  });
  return { db, q };
}

/** Starts DuckDB in the background; safe to call many times. */
export function warmUpSql() {
  if (!started) {
    setStatus("loading");
    started = boot();
    started.then(() => setStatus("ready"), (e: Error) => { started = null; setStatus("failed", e.message); });
  }
  return started;
}

async function restart() {
  const old = started;
  started = null;
  old?.then(({ db }) => db.terminate()).catch(() => {});
  setStatus("idle");
  warmUpSql().catch(() => {});
}

/** Stops a running query by replacing the database (the sample data is loaded again). */
export const stopSql = () => { void restart(); };

function serial<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
}

/** Runs a script on a fresh copy of the sample data. */
export function runQuery(code: string): Promise<RunOutput> {
  return serial(async () => {
    const { q } = await warmUpSql();
    setStatus("running");
    let timer = 0;
    try {
      return await Promise.race([
        runSql(q, code),
        new Promise<RunOutput>((resolve) => {
          timer = window.setTimeout(() => {
            void restart();
            resolve({ results: [], error: `Stopped after ${LIMIT_MS / 1000} seconds. A join without a condition can make billions of rows: check every JOIN has its ON.`, ms: LIMIT_MS });
          }, LIMIT_MS);
        }),
      ]);
    } finally {
      clearTimeout(timer);
      if (status === "running") setStatus("ready");
    }
  });
}

/** Runs the learner's code and the solution, and compares their last tables. */
export async function checkQuery(code: string, solution: string): Promise<{ got: RunOutput; checks: Check[] }> {
  const got = await runQuery(code);
  const want = await runQuery(solution);
  if (want.error) throw new Error(`The solution itself failed, please report this lesson: ${want.error}`);
  return { got, checks: compare(got, want) };
}

export function useSqlStatus(): [SqlStatus, string] {
  const s = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => status);
  return [s, failure];
}
