// Runs every exercise and example with the engines the browser uses.
//   SQL (DuckDB): an exercise's solution must pass its own checks, and the untouched starter must not;
//   every ~~~sql run example must run without an error (or with one, when marked ~~~sql run fails).
//   Python (Pyodide, needs `npm run offline`): the solution must pass all of its tests, the starter must
//   fail at least one; every ~~~python run example must run without an error.
//   npm run check               all lessons
//   npm run check -- joins      only lessons whose id contains one of the words
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadLessons, loadProjects, loadTranslations } from "./load-lessons.mjs";
import { sqlEngine } from "./sql-node.mjs";

const root = process.cwd();
const only = process.argv.slice(2);
const english = loadLessons(root).lessons;
const projects = loadProjects(root);
const docs = [...english, ...projects, ...loadTranslations(root, english), ...loadTranslations(root, projects)]
  .filter((l) => !only.length || only.some((w) => l.id.includes(w)));
const blocks = docs.flatMap((l) => l.blocks.map((b) => ({ l, b })));
const isPy = ({ b }) => (b.type === "exercise" || b.type === "example") && b.lang === "python";
const isSql = ({ b }) => (b.type === "exercise" || b.type === "example") && b.lang === "sql";

// files a lesson writes (COPY ... TO 'stores_export.csv') land in a scratch folder, not in the repo
const scratch = mkdtempSync(join(tmpdir(), "data-atlas-check-"));
process.chdir(scratch);
process.on("exit", () => rmSync(scratch, { recursive: true, force: true }));

let fails = 0, count = 0;
const t0 = Date.now();
const fail = (where, ...lines) => { fails++; console.error(`FAIL ${where}`); for (const x of lines) console.error("  " + x); };

if (blocks.some(isSql)) {
  const sql = await sqlEngine();
  for (const { l, b } of blocks.filter(isSql)) {
    count++;
    const where = `${l.path} ${b.type === "exercise" ? b.id : "example: " + b.code.split("\n")[0]}`;
    if (b.type === "example") {
      const r = await sql.run(b.code);
      if (r.error && !b.fails) fail(where, r.error);
      if (!r.error && b.fails) fail(where, "is marked `fails` but runs without an error");
      continue;
    }
    const want = await sql.run(b.solution);
    if (want.error) { fail(where, "solution: " + want.error); continue; }
    if (!sql.lastTable(want)) { fail(where, "the solution returns no table"); continue; }
    const okSol = sql.compare(want, want).every((c) => c.ok);
    const okStarter = !sql.compare(await sql.run(b.starter), want).every((c) => c.ok);
    if (!okSol) fail(where, "the solution does not pass its own checks");
    if (!okStarter) fail(where, "the starter already passes");
    // an ORDER BY with ties would make the expected order a matter of luck
    if (sql.lastTable(want).ordered) {
      const again = await sql.run(b.solution);
      if (!sql.compare(again, want).every((c) => c.ok)) fail(where, "the solution's ORDER BY leaves ties: add a column that breaks them");
    }
  }
}

if (blocks.some(isPy)) {
  const pkg = join(root, "public", "pyodide") + "/";
  if (!existsSync(pkg + "offline.json")) { console.error("Run `npm run offline` first so the Python packages are local."); process.exit(1); }
  const { loadPyodide } = await import("pyodide");
  const py = await loadPyodide({ packageBaseUrl: pkg });
  await py.loadPackage(["numpy", "pandas", "matplotlib"], { messageCallback: () => {} });
  py.runPython(readFileSync(join(root, "src", "py", "harness.py"), "utf8"));
  py.FS.mkdirTree("/data");
  for (const f of readdirSync(join(root, "data")).filter((f) => f.endsWith(".csv"))) py.FS.writeFile(`/data/${f}`, readFileSync(join(root, "data", f), "utf8"));
  py.runPython("import os; os.chdir('/data')");
  const runTests = py.globals.get("run_tests");
  const runCode = py.globals.get("run_code");
  for (const { l, b } of blocks.filter(isPy)) {
    count++;
    const t = Date.now();
    await py.loadPackagesFromImports(b.type === "example" ? b.code : b.solution + b.tests, { messageCallback: () => {} });
    if (b.type === "example") {
      const r = JSON.parse(runCode(b.code));
      if (!!r.error !== !!b.fails) fail(`${l.path} example: ${b.code.split("\n")[0]}`, r.error ?? "is marked `fails` but runs without an error");
      continue;
    }
    const sol = JSON.parse(runTests(b.solution, b.tests));
    const okSol = !sol.error && sol.results.length > 0 && sol.results.every((r) => r.ok);
    const st = JSON.parse(runTests(b.starter, b.tests));
    const okStarter = !!st.error || st.results.some((r) => !r.ok);
    if (!okSol) fail(`${l.path} ${b.id}`, "solution: " + (sol.error ?? sol.results.filter((r) => !r.ok).map((r) => `${r.name}: ${r.message}`).join("; ")));
    if (!okStarter) fail(`${l.path} ${b.id}`, "the starter already passes every test");
    const ms = Date.now() - t;
    if (ms > 8000) console.warn(`slow ${l.path} ${b.id ?? "example"}: ${ms} ms`);
  }
}
console.log(`${count - fails} of ${count} exercises and examples ok in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(fails ? 1 : 0);
