// Visuals for the data engineer lessons: normal forms, star schemas, slowly changing dimensions,
// row and column storage, pipelines as graphs, stream windows and data tests.
import { useState } from "react";
import { Btn, Choice, Controls, Figure, Readout, T } from "./kit.tsx";

type Cell = string | number | null;
function Tbl({ name, cols, rows, hi = [], keyCols = [] }: { name?: string; cols: string[]; rows: Cell[][]; hi?: number[]; keyCols?: number[] }) {
  return (
    <div className="mini-wrap">
      {name && <p className="mini-cap">{name}</p>}
      <table className="mini">
        <thead><tr>{cols.map((c, i) => <th key={i} scope="col" className={keyCols.includes(i) ? "hi" : undefined}>{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, j) => <tr key={j} className={hi.includes(j) ? "hi" : undefined}>{r.map((v, i) => <td key={i}>{v === null ? <span className="null">NULL</span> : v}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/* ---------- normalising a flat table */
export function NormalForms() {
  const [step, setStep] = useState<"flat" | "split">("flat");
  return (
    <Figure wide title="One flat table, or three linked ones" caption="In the flat table, the store's city and the product's price are repeated on every row. Change a price and every copy must change, or the table contradicts itself. Normalised, each fact is stored once and the rows point to it by key.">
      <Controls><Choice label="Design" value={step} onChange={setStep} options={[["flat", "Flat"], ["split", "Normalised"]]} /></Controls>
      {step === "flat" ? (
        <Tbl cols={["order_id", "store", "store_city", "product", "price", "qty"]} rows={[[1001, "Tunjungan", "Surabaya", "Cold Brew", 35000, 1], [1001, "Tunjungan", "Surabaya", "Croissant", 26000, 2], [1002, "Kemang", "Jakarta", "Cold Brew", 35000, 1], [1003, "Kemang", "Jakarta", "Cold Brew", 35000, 2]]} hi={[0, 2, 3]} />
      ) : (
        <div className="join-grid">
          <Tbl name="stores" cols={["store_id", "area", "city"]} rows={[[1, "Kemang", "Jakarta"], [4, "Tunjungan", "Surabaya"]]} keyCols={[0]} />
          <Tbl name="products" cols={["product_id", "name", "price"]} rows={[[6, "Cold Brew", 35000], [10, "Croissant", 26000]]} keyCols={[0]} />
          <Tbl name="order_items" cols={["order_id", "store_id", "product_id", "qty"]} rows={[[1001, 4, 6, 1], [1001, 4, 10, 2], [1002, 1, 6, 1], [1003, 1, 6, 2]]} />
        </div>
      )}
      <Readout>{step === "flat" ? T("Cold Brew's price is stored three times. An update that misses one row creates two prices for one product: an update anomaly.") : T("Each price and each city is stored once. Joins put the flat view back together whenever it is needed.")}</Readout>
    </Figure>
  );
}

/* ---------- a star schema */
const DIMS = [
  { id: "date", name: "dim_date", cols: ["date_key", "date", "month", "weekday", "is_weekend"], x: 250, y: 8 },
  { id: "store", name: "dim_store", cols: ["store_key", "area", "city", "opened_on"], x: 470, y: 120 },
  { id: "product", name: "dim_product", cols: ["product_key", "name", "category", "price"], x: 250, y: 232 },
  { id: "customer", name: "dim_customer", cols: ["customer_key", "city", "channel", "signup_month"], x: 20, y: 120 },
];
export function StarSchema() {
  const [pick, setPick] = useState("date");
  const d = DIMS.find((x) => x.id === pick)!;
  const questions: Record<string, string> = {
    date: "Revenue per weekday, per month, weekend against weekdays.",
    store: "Revenue per city, per store, per store age.",
    product: "Quantity per category, best sellers, price bands.",
    customer: "Revenue per acquisition channel, per customer city.",
  };
  return (
    <Figure wide title="A star schema" caption="One fact table in the middle holds the events and their numbers, one row per order line. Dimension tables around it hold the descriptions you group and filter by. Every question is the fact table joined to a few dimensions.">
      <svg className="viz-svg erd" viewBox="0 0 640 330" role="img" aria-label={T("Star schema with a sales fact table and four dimensions")}>
        {DIMS.map((x) => <line key={x.id} className={`erd-link${x.id === pick ? " on" : ""}`} x1={320} y1={165} x2={x.x + 75} y2={x.y + 45} style={{ stroke: x.id === pick ? "var(--accent)" : "var(--rule-strong)" }} />)}
        <g className="erd-table on">
          <rect x={235} y={118} width={170} height={96} rx={6} />
          <text x={245} y={136} className="erd-name">fact_sales</text>
          {["date_key, store_key", "product_key, customer_key", "quantity, revenue"].map((c, i) => <text key={c} x={245} y={156 + i * 17} className={i < 2 ? "erd-key" : undefined}>{c}</text>)}
        </g>
        {DIMS.map((x) => (
          <g key={x.id} className={`erd-table${x.id === pick ? " near" : ""}`} role="button" tabIndex={0} aria-pressed={x.id === pick} aria-label={x.name}
             onClick={() => setPick(x.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick(x.id); } }}>
            <rect x={x.x} y={x.y} width={150} height={22 + x.cols.length * 16} rx={6} />
            <text x={x.x + 8} y={x.y + 16} className="erd-name">{x.name}</text>
            {x.cols.map((c, i) => <text key={c} x={x.x + 8} y={x.y + 34 + i * 16} className={i === 0 ? "erd-key" : undefined}>{c}</text>)}
          </g>
        ))}
      </svg>
      <Readout><strong>{d.name}:</strong> {T(questions[pick])}</Readout>
    </Figure>
  );
}

/* ---------- slowly changing dimensions */
export function Scd() {
  const [type, setType] = useState<"1" | "2">("2");
  const [changed, setChanged] = useState(false);
  const before: Cell[][] = [[6, "Cold Brew", 35000, "2025-01-01", null, "yes"]];
  const rows: Cell[][] = !changed ? before : type === "1" ? [[6, "Cold Brew", 38000, "2025-01-01", null, "yes"]] : [[6, "Cold Brew", 35000, "2025-01-01", "2025-10-01", "no"], [6, "Cold Brew", 38000, "2025-10-01", null, "yes"]];
  return (
    <Figure title="When a description changes: overwrite or keep history" caption="On 1 October the price of Cold Brew rises to 38 000. Type 1 overwrites it, so old sales now look as if they were sold at the new price. Type 2 closes the old row and adds a new one, so each sale can be joined to the price valid on its date.">
      <Controls>
        <Choice label="SCD type" value={type} onChange={(v) => { setType(v); }} options={[["1", "Type 1: overwrite"], ["2", "Type 2: add a row"]]} />
        <Btn primary onClick={() => setChanged(!changed)}>{changed ? "Undo the change" : "Raise the price"}</Btn>
      </Controls>
      <Tbl name="dim_product" cols={["product_id", "name", "price", "valid_from", "valid_to", "is_current"]} rows={rows} hi={changed ? [rows.length - 1] : []} />
    </Figure>
  );
}

/* ---------- row and column storage */
const ROWS: Cell[][] = [[1001, "Jakarta", "completed", 32000], [1002, "Bandung", "cancelled", 25000], [1003, "Jakarta", "completed", 57000], [1004, "Medan", "completed", 28000]];
export function RowColumn() {
  const [layout, setLayout] = useState<"row" | "column">("row");
  const cells = layout === "row" ? ROWS.flatMap((r, j) => r.map((v, i) => ({ v, i, j }))) : ROWS[0].flatMap((_, i) => ROWS.map((r, j) => ({ v: r[i], i, j })));
  return (
    <Figure wide title="Rows or columns on disk" caption="A row store (CSV, most application databases) keeps each record together: good for reading or writing one order. A column store (Parquet, DuckDB, warehouses) keeps each column together: SUM(amount) reads only the amount column, and similar values side by side compress well.">
      <Controls><Choice label="Layout" value={layout} onChange={setLayout} options={[["row", "Row store"], ["column", "Column store"]]} /></Controls>
      <div className="storage">
        {cells.map((c, k) => <span key={k} className={`cell col${c.i}${c.i === 3 ? " read" : ""}`}>{c.v}</span>)}
      </div>
      <Readout>{layout === "row" ? T("To sum the amounts, the reader passes over every value of every row: the highlighted cells are scattered.") : T("To sum the amounts, the reader takes one block: the highlighted cells are together, and the other columns are skipped.")}</Readout>
    </Figure>
  );
}

/* ---------- a pipeline as a graph of tasks */
const TASKS = [
  { id: "extract_orders", deps: [] as string[], x: 10, y: 20 },
  { id: "extract_items", deps: [] as string[], x: 10, y: 90 },
  { id: "extract_stores", deps: [] as string[], x: 10, y: 160 },
  { id: "stg_orders", deps: ["extract_orders"], x: 200, y: 20 },
  { id: "stg_items", deps: ["extract_items"], x: 200, y: 90 },
  { id: "fact_sales", deps: ["stg_orders", "stg_items", "extract_stores"], x: 390, y: 70 },
  { id: "test_fact", deps: ["fact_sales"], x: 390, y: 160 },
  { id: "dashboard", deps: ["test_fact"], x: 560, y: 115 },
];
export function PipelineDag() {
  const [failed, setFailed] = useState<string | null>(null);
  const blocked = new Set<string>();
  if (failed) {
    blocked.add(failed);
    let grew = true;
    while (grew) { grew = false; for (const t of TASKS) if (!blocked.has(t.id) && t.deps.some((d) => blocked.has(d))) { blocked.add(t.id); grew = true; } }
  }
  const pos = (id: string) => TASKS.find((t) => t.id === id)!;
  return (
    <Figure wide title="A pipeline is a graph of tasks" caption="Each task runs when all the tasks it depends on have succeeded. Press a task to make it fail: everything downstream waits, everything else still runs. An orchestrator such as Airflow or Dagster schedules this graph, retries failures and shows where it stopped.">
      <svg className="viz-svg dag" viewBox="0 0 700 210" role="img" aria-label={T("Pipeline graph from extract tasks to the dashboard")}>
        <defs><marker id="dag-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" className="dag-head" /></marker></defs>
        {TASKS.flatMap((t) => t.deps.map((d) => { const a = pos(d); return <line key={d + t.id} className={blocked.has(t.id) ? "dag-edge off" : "dag-edge"} x1={a.x + 130} y1={a.y + 16} x2={t.x - 4} y2={t.y + 16} markerEnd="url(#dag-head)" />; }))}
        {TASKS.map((t) => (
          <g key={t.id} className={`dag-node${t.id === failed ? " failed" : blocked.has(t.id) ? " blocked" : ""}`} role="button" tabIndex={0} aria-pressed={t.id === failed} aria-label={t.id}
             onClick={() => setFailed(t.id === failed ? null : t.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFailed(t.id === failed ? null : t.id); } }}>
            <rect x={t.x} y={t.y} width={130} height={32} rx={6} />
            <text x={t.x + 65} y={t.y + 21} textAnchor="middle">{t.id}</text>
          </g>
        ))}
      </svg>
      <Readout>{failed ? `${failed} ${T("failed")}: ${blocked.size - 1} ${T("downstream tasks wait for it")}.` : T("All tasks succeeded. Press one to see what a failure blocks.")}</Readout>
    </Figure>
  );
}

/* ---------- windows over a stream */
const EV = [2, 7, 9, 14, 16, 17, 23, 26, 31, 33, 34, 38, 44, 52, 55, 58];
export function StreamWindows() {
  const [kind, setKind] = useState<"tumbling" | "sliding">("tumbling");
  const [size, setSize] = useState(15);
  const windows = kind === "tumbling" ? Array.from({ length: Math.ceil(60 / size) }, (_, k) => [k * size, (k + 1) * size]) : Array.from({ length: Math.floor((60 - size) / 5) + 1 }, (_, k) => [k * 5, k * 5 + size]);
  return (
    <Figure wide title="Counting events in windows of time" caption="A stream never ends, so aggregates are computed per window. Tumbling windows split time into back-to-back blocks; sliding windows overlap, so each event is counted in several. Minutes 0 to 60 of an hour of app events.">
      <Controls>
        <Choice label="Window" value={kind} onChange={setKind} options={[["tumbling", "Tumbling"], ["sliding", "Sliding (every 5 min)"]]} />
        <Choice label="Size" value={String(size) as "10" | "15" | "20"} onChange={(v) => setSize(Number(v))} options={[["10", "10 min"], ["15", "15 min"], ["20", "20 min"]]} />
      </Controls>
      <svg className="viz-svg" viewBox="0 0 620 170" role="img" aria-label={T("Events on a time line with windows below")}>
        <line x1={10} x2={610} y1={30} y2={30} className="axis-line" />
        {EV.map((m) => <circle key={m} cx={10 + m * 10} cy={30} r={5} className="ev-dot" />)}
        {windows.slice(0, 12).map(([a, b], k) => {
          const n = EV.filter((m) => m >= a && m < b).length;
          const y = kind === "tumbling" ? 55 : 50 + (k % 4) * 28;
          return <g key={k} className="win"><rect x={10 + a * 10} y={y} width={(b - a) * 10 - 2} height={22} rx={4} /><text x={10 + a * 10 + 6} y={y + 15}>{n}</text></g>;
        })}
      </svg>
      <Readout>{`${EV.length} ${T("events")}, ${windows.length} ${T("windows")}. `}{kind === "tumbling" ? T("Every event lands in exactly one window.") : T("Every event lands in several windows, giving a smoother moving count.")}</Readout>
    </Figure>
  );
}

/* ---------- data tests */
const TESTS = [
  { name: "unique(order_id)", ok: true, text: "No order id appears twice." },
  { name: "not_null(customer_id)", ok: true, text: "Every order has a customer." },
  { name: "accepted_values(status)", ok: true, text: "Status is completed, cancelled or refunded." },
  { name: "relationships(store_id → stores)", ok: true, text: "Every store id exists in stores." },
  { name: "freshness(ordered_at)", ok: false, text: "Medan's newest order is from 28 November, over 30 days before the end of the data: its feed may have stopped." },
];
export function QualityChecks() {
  const [run, setRun] = useState(false);
  return (
    <Figure title="Data tests run after every load" caption="Each test is a query that returns the rows breaking a rule; zero rows means it passes. A failing test stops the pipeline before wrong numbers reach a dashboard.">
      <Controls><Btn primary onClick={() => setRun(!run)}>{run ? "Reset" : "Run the tests"}</Btn></Controls>
      <ul className="qtests">
        {TESTS.map((t) => <li key={t.name} className={run ? (t.ok ? "ok" : "no") : undefined}><code>{t.name}</code><span>{run ? (t.ok ? "✓ " : "✗ ") : ""}{T(t.text)}</span></li>)}
      </ul>
    </Figure>
  );
}
