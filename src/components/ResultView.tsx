// What a SQL run returned: one table per query (column types under the names, NULL marked, long
// results cut at 100 rows), a line per INSERT, UPDATE or DELETE, and the error, if any.
import type { ResultTable, RunOutput } from "../sql/core.ts";
import { tr } from "../lib/i18n.ts";
import ErrorNote from "./ErrorNote.tsx";

const SHOW = 100;
const NUMERIC = /^(TINYINT|SMALLINT|INTEGER|BIGINT|HUGEINT|UTINYINT|USMALLINT|UINTEGER|UBIGINT|FLOAT|DOUBLE|DECIMAL|REAL)/;

export function Table({ t, caption }: { t: ResultTable; caption?: string }) {
  const typed = t.types.some(Boolean);
  const shown = t.rows.slice(0, SHOW);
  return (
    <div className="result">
      <div className="result-scroll" tabIndex={0} role="region" aria-label={caption ?? tr("Query result", "Hasil query")}>
        <table>
          <thead>
            <tr>{t.columns.map((c, i) => <th key={i} scope="col" className={NUMERIC.test(t.types[i]) ? "num" : undefined}>{c}{typed && <span className="type">{t.types[i].toLowerCase()}</span>}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((r, j) => (
              <tr key={j}>{r.map((v, i) => <td key={i} className={NUMERIC.test(t.types[i]) ? "num" : undefined}>{v === null ? <span className="null">NULL</span> : v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="result-count">
        {t.rows.length === 1 ? tr("1 row", "1 baris") : tr(`${t.rows.length} rows`, `${t.rows.length} baris`)}
        {t.rows.length > SHOW ? tr(`, the first ${SHOW} shown`, `, ${SHOW} pertama ditampilkan`) : ""}
      </p>
    </div>
  );
}

export default function ResultView({ r }: { r: RunOutput }) {
  return (
    <div className="output">
      {r.results.map((x, i) => x.kind === "table" ? <Table key={i} t={x} /> : <p key={i} className="note-line">{localNote(x.text)}</p>)}
      {r.error && <pre className="err">{r.error}</pre>}
      <ErrorNote message={r.error} />
      {!r.error && r.results.length === 0 && <p className="muted small">{tr("Nothing to run: write a statement such as SELECT * FROM orders;", "Tidak ada yang dijalankan: tulis pernyataan seperti SELECT * FROM orders;")}</p>}
    </div>
  );
}

/** "UPDATE: 3 rows changed" and "CREATE TABLE: done" in the site's language. */
function localNote(text: string) {
  const changed = /^(\w+): (\d+) rows? changed$/.exec(text);
  if (changed) return tr(text, `${changed[1]}: ${changed[2]} baris berubah`);
  const done = /^(.+): done$/.exec(text);
  if (done) return tr(`${done[1]}: done`, `${done[1]}: selesai`);
  return text;
}
