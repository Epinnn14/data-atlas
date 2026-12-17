// DuckDB for the Node checks: the same duckdb-wasm build the page uses, and the page's own
// src/sql/core.ts (bundled on the fly), so lesson checks see exactly what learners see.
import { build } from "esbuild";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const require = createRequire(import.meta.url);
const root = join(dirname(new URL(import.meta.url).pathname), "..");

export async function sqlEngine() {
  const out = await build({
    entryPoints: [join(root, "src/sql/core.ts")], bundle: true, format: "esm", platform: "node", write: false,
    plugins: [{ name: "raw", setup(b) {
      b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: join(a.resolveDir, a.path.replace(/\?raw$/, "")), namespace: "raw" }));
      b.onLoad({ filter: /.*/, namespace: "raw" }, (a) => ({ contents: readFileSync(a.path, "utf8"), loader: "text" }));
    } }],
  });
  const file = join(mkdtempSync(join(tmpdir(), "sqlcore-")), "core.mjs");
  writeFileSync(file, out.outputFiles[0].text);
  const core = await import(pathToFileURL(file).href);

  const duckdb = require("@duckdb/duckdb-wasm/dist/duckdb-node-blocking.cjs");
  const dist = dirname(require.resolve("@duckdb/duckdb-wasm/dist/duckdb-node-blocking.cjs"));
  const db = await duckdb.createDuckDB(
    { mvp: { mainModule: join(dist, "duckdb-mvp.wasm"), mainWorker: "" }, eh: { mainModule: join(dist, "duckdb-eh.wasm"), mainWorker: "" } },
    new duckdb.VoidLogger(), duckdb.NODE_RUNTIME);
  await db.instantiate();
  const conn = db.connect();
  const q = async (sql) => conn.query(sql);
  await core.loadSample(q, async (name) => db.registerFileText(name, readFileSync(join(root, "data", name), "utf8")));
  return { ...core, run: (code) => core.runSql(q, code), version: db.getVersion() };
}
