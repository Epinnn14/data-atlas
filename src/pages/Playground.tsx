// Free SQL (DuckDB) or Python (pandas, matplotlib) on the sample data, for trying things outside
// the exercises. The tables and their columns are listed next to the editor.
import { useState } from "react";
import { tr } from "../lib/i18n.ts";
import Editor from "../components/Editor.tsx";
import { Output } from "../components/Output.tsx";
import ResultView from "../components/ResultView.tsx";
import { runCode, stop, type RunResult } from "../py/runner.ts";
import { runQuery, stopSql } from "../sql/runner.ts";
import type { RunOutput } from "../sql/core.ts";
import { saveCode, savedCode } from "../lib/progress.ts";
import { SCHEMA_TABLES } from "../sql/schema.ts";

const START = {
  sql: `-- Revenue per city in 2025, from completed orders only
SELECT s.city,
       COUNT(DISTINCT o.order_id) AS orders,
       SUM(i.quantity * i.unit_price) AS revenue
FROM orders o
JOIN stores s USING (store_id)
JOIN order_items i USING (order_id)
WHERE o.status = 'completed'
GROUP BY s.city
ORDER BY revenue DESC;
`,
  python: `import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
per_month = orders.groupby(orders["ordered_at"].dt.month)["order_id"].count()
print(per_month)

per_month.plot(kind="bar", title="Orders per month, 2025")
plt.xlabel("month")
plt.show()
`,
};
type Lang = keyof typeof START;

export default function Playground() {
  const [lang, setLang] = useState<Lang>(() => (savedCode("playground-lang") === "python" ? "python" : "sql"));
  const [code, setCode] = useState(() => savedCode(`playground-${lang}`) ?? START[lang]);
  const [busy, setBusy] = useState(false);
  const [sqlOut, setSqlOut] = useState<RunOutput | null>(null);
  const [pyOut, setPyOut] = useState<RunResult | null>(null);
  const [err, setErr] = useState("");
  const pick = (l: Lang) => {
    setLang(l);
    saveCode("playground-lang", l);
    setCode(savedCode(`playground-${l}`) ?? START[l]);
    setSqlOut(null); setPyOut(null); setErr("");
  };
  const run = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      if (lang === "sql") setSqlOut(await runQuery(code));
      else setPyOut(await runCode(code));
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <main id="main" tabIndex={-1} className="page">
      <header className="page-head">
        <h1>{tr("Playground", "Playground")}</h1>
        <p className="lede">{tr("Query the Kopi Kita sample data with SQL, or load it in Python with pandas. Everything runs in your browser, and every run starts from a fresh copy of the data.", "Query data contoh Kopi Kita dengan SQL, atau muat dengan pandas di Python. Semuanya berjalan di browsermu, dan setiap run mulai dari salinan data yang baru.")}</p>
        <div className="seg" role="group" aria-label={tr("Language", "Bahasa pemrograman")}>
          <button type="button" aria-pressed={lang === "sql"} onClick={() => pick("sql")}>SQL</button>
          <button type="button" aria-pressed={lang === "python"} onClick={() => pick("python")}>Python</button>
        </div>
      </header>
      <div className="play-grid">
        <div>
          <Editor key={lang} lang={lang} value={code} onChange={(v) => { setCode(v); saveCode(`playground-${lang}`, v); }} onSubmit={run} label={tr("Playground code", "Kode playground")} minLines={16} />
          <div className="ex-bar">
            <button className="btn primary" onClick={run} disabled={busy}>{busy ? tr("Running…", "Menjalankan…") : tr("Run", "Jalankan")}<kbd>Ctrl ↵</kbd></button>
            {busy && <button className="btn ghost" onClick={lang === "sql" ? stopSql : stop}>{tr("Stop", "Hentikan")}</button>}
            <span className="grow" />
            <button className="btn ghost" onClick={() => { if (confirm(tr("Replace your code with the example?", "Ganti kodemu dengan contoh?"))) { setCode(START[lang]); saveCode(`playground-${lang}`, null); } }}>{tr("Reset", "Ulang")}</button>
          </div>
          {err && <div className="report bad" role="status"><pre>{err}</pre></div>}
          {lang === "sql" && sqlOut && <div className="report" role="status"><ResultView r={sqlOut} /></div>}
          {lang === "python" && pyOut && <div className="report" role="status"><Output r={pyOut} /></div>}
        </div>
        <aside className="schema" aria-labelledby="schema-h">
          <h2 id="schema-h">{tr("The sample data", "Data contoh")}</h2>
          <p className="small muted">{lang === "sql" ? tr("Tables you can query:", "Tabel yang bisa kamu query:") : tr("CSV files in the working folder, one per table:", "File CSV di folder kerja, satu per tabel:")}</p>
          {SCHEMA_TABLES.map((t) => (
            <details key={t.name}>
              <summary><code>{lang === "sql" ? t.name : `${t.name}.csv`}</code></summary>
              <ul className="cols">
                {t.columns.map((c) => <li key={c.name}><code>{c.name}</code> <span className="muted">{c.type.toLowerCase()}</span>{c.note && <span className="small muted"> · {c.note}</span>}</li>)}
              </ul>
            </details>
          ))}
        </aside>
      </div>
    </main>
  );
}
