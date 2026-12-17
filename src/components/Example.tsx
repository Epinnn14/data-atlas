// A runnable example inside a lesson: the reader can change the code and run it on the sample data.
import { useState } from "react";
import { tr } from "../lib/i18n.ts";
import type { Example as Ex } from "../lib/lesson.ts";
import { runQuery, stopSql, useSqlStatus } from "../sql/runner.ts";
import type { RunOutput } from "../sql/core.ts";
import { runCode, stop, usePyStatus, type RunResult } from "../py/runner.ts";
import Editor from "./Editor.tsx";
import ResultView from "./ResultView.tsx";
import { Output } from "./Output.tsx";

type Got = { lang: "sql"; r: RunOutput } | { lang: "python"; r: RunResult } | { lang: "error"; message: string };

export default function Example({ ex, n }: { ex: Ex; n: number }) {
  const start = ex.code.replace(/\n$/, "");
  const [code, setCode] = useState(start);
  const [busy, setBusy] = useState(false);
  const [got, setGot] = useState<Got | null>(null);
  const [sqlStatus] = useSqlStatus();
  const [pyStatus] = usePyStatus();
  const starting = ex.lang === "sql" ? sqlStatus === "loading" || sqlStatus === "idle" : pyStatus === "loading" || pyStatus === "idle";
  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setGot(ex.lang === "sql" ? { lang: "sql", r: await runQuery(code) } : { lang: "python", r: await runCode(code) });
    } catch (e) {
      setGot({ lang: "error", message: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const label = ex.lang === "sql" ? "SQL" : "Python";
  return (
    <section className="example" aria-label={tr(`Example ${n}, ${label}`, `Contoh ${n}, ${label}`)}>
      <Editor lang={ex.lang} value={code} onChange={setCode} onSubmit={run} label={tr(`Example ${n}: ${label} you can edit`, `Contoh ${n}: ${label} yang bisa diubah`)}
              minLines={Math.min(14, code.split("\n").length)} />
      <div className="ex-bar">
        <button className="btn primary" onClick={run} disabled={busy}>{busy ? tr("Running…", "Menjalankan…") : tr("Run", "Jalankan")}<kbd>Ctrl ↵</kbd></button>
        {busy && <button className="btn ghost" onClick={ex.lang === "sql" ? stopSql : stop}>{tr("Stop", "Hentikan")}</button>}
        <span className="grow" />
        {code !== start && <button className="btn ghost" onClick={() => { setCode(start); setGot(null); }}>{tr("Reset", "Ulang")}</button>}
        <span className="lang-tag">{label}</span>
      </div>
      {busy && starting && <p className="muted small">{ex.lang === "sql" ? tr("Starting DuckDB in your browser. The first time takes a few seconds.", "Menyalakan DuckDB di browsermu. Pertama kali butuh beberapa detik.") : tr("Starting Python in your browser. The first time takes a few seconds.", "Menyalakan Python di browsermu. Pertama kali butuh beberapa detik.")}</p>}
      {got && (got.lang === "sql" ? <ResultView r={got.r} /> : got.lang === "python" ? <Output r={got.r} /> : <div className="report bad"><pre>{got.message}</pre></div>)}
    </section>
  );
}
