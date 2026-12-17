/**
 * Runs SQL for the lessons with DuckDB. The sample data (data/*.csv, tables from data/schema.sql) is
 * loaded once into DuckDB's default database; every run gets a fresh copy of it in a database called
 * `kopi`, so nothing a learner changes survives into the next run. Query results come back as text
 * cells formatted by DuckDB itself, with the column types from DESCRIBE. The browser worker and the
 * Node checks (scripts/sql-node.mjs) share this file, so the checks see what the page shows.
 */
import SCHEMA from "../../data/schema.sql?raw";

/** The part of a DuckDB connection this file needs; the browser's is async, Node's is wrapped to match. */
export interface Arrowish {
  numRows: number;
  schema: { fields: { name: string }[] };
  getChildAt(i: number): { get(j: number): unknown } | null;
}
export type Query = (sql: string) => Promise<Arrowish>;

export const TABLES = ["stores", "customers", "products", "orders", "order_items", "events", "raw_customers"] as const;

export interface ResultTable { kind: "table"; columns: string[]; types: string[]; rows: (string | null)[][]; ordered: boolean }
export interface ResultNote { kind: "note"; text: string }
export type Result = ResultTable | ResultNote;
export interface RunOutput { results: Result[]; error: string | null; ms: number }

/** Splits a script into statements at semicolons that are not inside quotes or comments. */
export function splitStatements(sql: string): string[] {
  const out: string[] = [];
  let cur = "";
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    const two = sql.slice(i, i + 2);
    if (two === "--") {
      const end = sql.indexOf("\n", i);
      const stop = end < 0 ? sql.length : end;
      cur += sql.slice(i, stop);
      i = stop;
    } else if (two === "/*") {
      const end = sql.indexOf("*/", i + 2);
      const stop = end < 0 ? sql.length : end + 2;
      cur += sql.slice(i, stop);
      i = stop;
    } else if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < sql.length && !(sql[j] === c && sql[j + 1] !== c)) j += sql[j] === c ? 2 : 1;
      cur += sql.slice(i, j + 1);
      i = j + 1;
    } else if (c === ";") {
      if (stripComments(cur).trim()) out.push(cur.trim());
      cur = "";
      i++;
    } else {
      cur += c;
      i++;
    }
  }
  if (stripComments(cur).trim()) out.push(cur.trim());
  return out;
}

function stripComments(s: string) {
  return s.replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
}

/** The statement with strings, comments and everything inside brackets removed: what is left is the top level. */
function topLevel(stmt: string) {
  let s = stripComments(stmt).replace(/'(?:[^']|'')*'/g, "''");
  let prev = "";
  while (prev !== s) { prev = s; s = s.replace(/\([^()]*\)/g, "()"); }
  return s;
}

/** True when the statement's own ORDER BY fixes the row order (not one inside a subquery or window). */
export const isOrdered = (stmt: string) => /\border\s+by\b/i.test(topLevel(stmt));

const cell = (v: unknown): string | null => (v === null || v === undefined ? null : typeof v === "bigint" ? v.toString() : String(v));

function rowsOf(t: Arrowish): (string | null)[][] {
  const cols = t.schema.fields.map((_, i) => t.getChildAt(i)!);
  const rows: (string | null)[][] = [];
  for (let j = 0; j < t.numRows; j++) rows.push(cols.map((c) => cell(c.get(j))));
  return rows;
}

/** Loads the sample data into DuckDB's default database; `register` makes each CSV readable by name. */
export async function loadSample(q: Query, register: (name: string) => Promise<void>) {
  await q(SCHEMA);
  for (const t of TABLES) {
    await register(`${t}.csv`);
    await q(`COPY ${t} FROM '${t}.csv' (HEADER)`);
  }
}

/** A clean copy of the sample data in the database `kopi`, made current. */
async function reset(q: Query) {
  await q("USE memory");
  await q("DETACH DATABASE IF EXISTS kopi");
  await q("ATTACH ':memory:' AS kopi");
  await q("USE kopi");
  await q(SCHEMA);
  for (const t of TABLES) await q(`INSERT INTO ${t} SELECT * FROM memory.main.${t}`);
}

function verbOf(stmt: string) {
  const words = stripComments(stmt).trim().split(/\s+/).slice(0, 3).map((w) => w.toUpperCase());
  if (words[0] === "CREATE" && words[1] === "OR") return `CREATE ${words[2] === "REPLACE" ? stripComments(stmt).trim().split(/\s+/)[3]?.toUpperCase() ?? "" : ""}`.trim();
  if (words[0] === "CREATE" || words[0] === "DROP" || words[0] === "ALTER") return `${words[0]} ${words[1] === "TEMP" || words[1] === "TEMPORARY" ? words[2] : words[1]}`;
  return words[0];
}

/**
 * Runs every statement of `code` on a fresh copy of the data. A query becomes a table of text cells;
 * INSERT, UPDATE and DELETE report how many rows changed; other statements a short note. It stops
 * at the first error, keeping the results before it.
 */
export async function runSql(q: Query, code: string): Promise<RunOutput> {
  const t0 = Date.now();
  const results: Result[] = [];
  try {
    await reset(q);
  } catch (e) {
    return { results, error: `The sample data could not be prepared: ${(e as Error).message}`, ms: 0 };
  }
  for (const stmt of splitStatements(code)) {
    try {
      let described: Arrowish | null = null;
      try { described = await q(`DESCRIBE ${stmt}`); } catch { /* not a query */ }
      if (described) {
        const d = rowsOf(described);
        const names = described.schema.fields.map((f) => f.name);
        const ni = names.indexOf("column_name");
        const ti = names.indexOf("column_type");
        const t = await q(`SELECT COLUMNS(*)::VARCHAR FROM (\n${stmt}\n)`);
        results.push({ kind: "table", columns: d.map((r) => r[ni] ?? ""), types: d.map((r) => r[ti] ?? ""), rows: rowsOf(t), ordered: isOrdered(stmt) });
        continue;
      }
      const t = await q(stmt);
      const verb = verbOf(stmt);
      const cols = t.schema.fields.map((f) => f.name);
      if (/^(INSERT|UPDATE|DELETE)$/.test(verb) && cols.length === 1 && t.numRows === 1) {
        const n = Number(cell(t.getChildAt(0)!.get(0)));
        results.push({ kind: "note", text: `${verb}: ${n} ${n === 1 ? "row" : "rows"} changed` });
      } else if (cols.length && t.numRows && !/^(CREATE|DROP|ALTER|USE|SET|ATTACH|DETACH|COPY|INSTALL|LOAD|BEGIN|COMMIT|ROLLBACK)/.test(verb)) {
        results.push({ kind: "table", columns: cols, types: cols.map(() => ""), rows: rowsOf(t), ordered: true });
      } else {
        results.push({ kind: "note", text: `${verb}: done` });
      }
    } catch (e) {
      return { results, error: (e as Error).message, ms: Date.now() - t0 };
    }
  }
  return { results, error: null, ms: Date.now() - t0 };
}

/** The last table a run produced: what an exercise is checked on. */
export const lastTable = (r: RunOutput) => [...r.results].reverse().find((x): x is ResultTable => x.kind === "table") ?? null;

export interface Check { name: string; ok: boolean; message?: string }

const num = (s: string | null) => (s !== null && /^-?\d+(\.\d+)?(e-?\d+)?$/i.test(s.trim()) ? Number(s) : null);
function same(a: string | null, b: string | null) {
  if (a === b) return true;
  const x = num(a), y = num(b);
  return x !== null && y !== null && Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(x), Math.abs(y));
}
const key = (r: (string | null)[]) => JSON.stringify(r.map((v) => (num(v) !== null ? String(Math.round(num(v)! * 1e6) / 1e6) : v)));

/**
 * Compares a learner's result with the solution's: the same columns (by name, any letter case), the
 * same number of rows, and the same values, in the same order when the solution sorts its rows.
 * The names of the checks are English; the page translates them.
 */
export function compare(got: RunOutput, want: RunOutput): Check[] {
  if (got.error) return [{ name: "The query runs", ok: false, message: got.error }];
  const checks: Check[] = [{ name: "The query runs", ok: true }];
  const g = lastTable(got);
  const w = lastTable(want)!;
  if (!g) return [...checks, { name: "It returns a table", ok: false, message: "The code ran, but no statement returned rows. End with a SELECT." }];
  const colsOk = g.columns.length === w.columns.length && g.columns.every((c, i) => c.toLowerCase() === w.columns[i].toLowerCase());
  checks.push({ name: `Columns: ${w.columns.join(", ")}`, ok: colsOk, message: colsOk ? undefined : `Your columns: ${g.columns.join(", ") || "(none)"}` });
  const countOk = g.rows.length === w.rows.length;
  checks.push({ name: `${w.rows.length} ${w.rows.length === 1 ? "row" : "rows"}`, ok: countOk, message: countOk ? undefined : `Your query returned ${g.rows.length}.` });
  let valuesOk = colsOk && countOk;
  let message: string | undefined;
  if (valuesOk) {
    if (w.ordered) {
      const bad = w.rows.findIndex((r, i) => !r.every((v, k) => same(g.rows[i][k], v)));
      if (bad >= 0) { valuesOk = false; message = `Row ${bad + 1} differs: expected ${fmtRow(w.rows[bad])}, got ${fmtRow(g.rows[bad])}.`; }
    } else {
      const want = w.rows.map(key).sort();
      const have = g.rows.map(key).sort();
      const i = want.findIndex((k, n) => k !== have[n]);
      if (i >= 0) { valuesOk = false; message = "Some rows hold different values. Compare your result with what the task asks for."; }
    }
  }
  checks.push({ name: w.ordered ? "The same values, in the same order" : "The same values (any order)", ok: valuesOk, message: colsOk && countOk ? message : "Fix the columns and the number of rows first." });
  return checks;
}
const fmtRow = (r: (string | null)[]) => `(${r.map((v) => v ?? "NULL").join(", ")})`;
