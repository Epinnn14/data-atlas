// Visuals for the foundations and SQL lessons. Most are small tables that change as you press the
// controls, because tables are what this course is about.
import { useState } from "react";
import { Btn, Choice, Controls, Figure, Readout, T } from "./kit.tsx";

type Cell = string | number | null;
/** A small table; `hi` marks rows to highlight, `dim` rows to grey out. */
function Mini({ cols, rows, hi = [], dim = [], caption, colHi = [] }: { cols: string[]; rows: Cell[][]; hi?: number[]; dim?: number[]; caption?: string; colHi?: number[] }) {
  return (
    <div className="mini-wrap">
      {caption && <p className="mini-cap">{T(caption)}</p>}
      <table className="mini">
        <thead><tr>{cols.map((c, i) => <th key={i} scope="col" className={colHi.includes(i) ? "hi" : undefined}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, j) => (
            <tr key={j} className={hi.includes(j) ? "hi" : dim.includes(j) ? "dim" : undefined}>
              {r.map((v, i) => <td key={i} className={colHi.includes(i) ? "hi" : undefined}>{v === null ? <span className="null">NULL</span> : v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- foundations: who does what along the life of data */
const STAGES = [
  { id: "source", name: "Sources", text: "Apps, tills, websites and spreadsheets create data as the business runs." },
  { id: "ingest", name: "Ingest", text: "Copy it out of those systems, on a schedule or as a stream." },
  { id: "store", name: "Store", text: "Keep it in a warehouse or lake, where it is safe and fast to query." },
  { id: "transform", name: "Transform", text: "Clean it, join it and model it into tables people can trust." },
  { id: "analyse", name: "Analyse", text: "Ask questions, test ideas, build charts and dashboards." },
  { id: "decide", name: "Decide", text: "Someone acts on the answer: a price, a stock order, a new store." },
];
const ROLES: Record<string, { name: string; stages: string[]; text: string }> = {
  engineer: { name: "Data engineer", stages: ["ingest", "store", "transform"], text: "Builds and runs the pipelines and the platform, so data arrives on time, complete and correct." },
  analytics: { name: "Analytics engineer", stages: ["transform", "analyse"], text: "Turns raw tables into clean, tested models with clear definitions, usually in SQL." },
  analyst: { name: "Data analyst", stages: ["analyse", "decide"], text: "Answers business questions with SQL, spreadsheets, statistics and charts, and explains what they mean." },
  scientist: { name: "Data scientist", stages: ["analyse", "decide"], text: "Builds predictions and experiments: models, forecasts, A/B tests." },
  is: { name: "Information systems analyst", stages: ["source", "decide"], text: "Designs the systems and processes that create the data, and makes sure they serve the organisation." },
};
export function DataLifecycle() {
  const [role, setRole] = useState("analyst");
  const r = ROLES[role];
  return (
    <Figure title="The life of data, and who works where" caption="Pick a role to see the stages it works on. Every role needs SQL; the stages decide what else.">
      <ol className="flow">
        {STAGES.map((s) => (
          <li key={s.id} className={r.stages.includes(s.id) ? "on" : undefined}>
            <strong>{T(s.name)}</strong>
            <span>{T(s.text)}</span>
          </li>
        ))}
      </ol>
      <Controls>
        <Choice label="Role" value={role} onChange={setRole} options={Object.entries(ROLES).map(([k, v]) => [k, v.name])} />
      </Controls>
      <Readout><strong>{T(r.name)}:</strong> {T(r.text)}</Readout>
    </Figure>
  );
}

/* ---------- foundations: wide versus tidy */
export function TidyData() {
  const [tidy, setTidy] = useState(false);
  return (
    <Figure title="The same numbers, wide and tidy" caption="Wide tables are easy to read; tidy tables are easy to compute with. In a tidy table every row is one observation and every column one variable, so a new month is a new row, not a new column.">
      <Controls>
        <Choice label="Shape" value={tidy ? "tidy" : "wide"} onChange={(v) => setTidy(v === "tidy")} options={[["wide", "Wide (one column per month)"], ["tidy", "Tidy (one row per store and month)"]]} />
      </Controls>
      {tidy ? (
        <Mini cols={["store", "month", "orders"]} rows={[["Kemang", "Jan", 41], ["Kemang", "Feb", 38], ["Kemang", "Mar", 45], ["Dago", "Jan", 22], ["Dago", "Feb", 27], ["Dago", "Mar", 25]]} colHi={[1]} />
      ) : (
        <Mini cols={["store", "Jan", "Feb", "Mar"]} rows={[["Kemang", 41, 38, 45], ["Dago", 22, 27, 25]]} colHi={[1, 2, 3]} />
      )}
      <Readout>{tidy ? T("6 rows × 3 columns. The months are values in one column: filter, group and join on them like any other value.") : T("2 rows × 4 columns. The months hide in the column names: \"total per month\" means adding columns by hand.")}</Readout>
    </Figure>
  );
}

/* ---------- foundations: the sample data as an entity-relationship diagram */
const ERD: { name: string; x: number; y: number; cols: string[] }[] = [
  { name: "customers", x: 10, y: 10, cols: ["customer_id PK", "name", "city", "signup_date", "channel"] },
  { name: "orders", x: 220, y: 10, cols: ["order_id PK", "customer_id FK", "store_id FK", "ordered_at", "status", "payment"] },
  { name: "stores", x: 430, y: 10, cols: ["store_id PK", "city", "area", "opened_on", "size_m2"] },
  { name: "order_items", x: 220, y: 200, cols: ["order_id FK", "product_id FK", "quantity", "unit_price"] },
  { name: "products", x: 430, y: 200, cols: ["product_id PK", "name", "category", "price"] },
  { name: "events", x: 10, y: 200, cols: ["event_id PK", "customer_id", "event_time", "event_name", "device"] },
];
const LINKS: [string, string, string][] = [["customers", "orders", "customer_id"], ["stores", "orders", "store_id"], ["orders", "order_items", "order_id"], ["products", "order_items", "product_id"], ["customers", "events", "customer_id"]];
export function KopiErd() {
  const [pick, setPick] = useState("orders");
  const box = (n: string) => ERD.find((t) => t.name === n)!;
  const W = 160, rowH = 17;
  const h = (t: (typeof ERD)[number]) => 26 + t.cols.length * rowH;
  const center = (t: (typeof ERD)[number]) => [t.x + W / 2, t.y + h(t) / 2];
  const related = new Set(LINKS.filter((l) => l[0] === pick || l[1] === pick).flatMap((l) => [l[0], l[1]]));
  return (
    <Figure wide title="Kopi Kita: the sample tables and how they connect" caption="Press a table to see its neighbours. A line joins a foreign key (FK) to the primary key (PK) it points to: that pair of columns is what you write after JOIN ... ON.">
      <svg className="viz-svg erd" viewBox="0 0 600 340" role="img" aria-label={T("Diagram of the six sample tables and the keys that connect them")}>
        {LINKS.map(([a, b, col]) => {
          const [x1, y1] = center(box(a));
          const [x2, y2] = center(box(b));
          const on = a === pick || b === pick;
          return (
            <g key={a + b} className={on ? "erd-link on" : "erd-link"}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} />
              {on && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 4} textAnchor="middle">{col}</text>}
            </g>
          );
        })}
        {ERD.map((t) => (
          <g key={t.name} className={`erd-table${t.name === pick ? " on" : related.has(t.name) ? " near" : ""}`} onClick={() => setPick(t.name)} role="button" tabIndex={0}
             aria-pressed={t.name === pick} aria-label={t.name} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick(t.name); } }}>
            <rect x={t.x} y={t.y} width={W} height={h(t)} rx={6} />
            <text x={t.x + 10} y={t.y + 18} className="erd-name">{t.name}</text>
            {t.cols.map((c, i) => <text key={c} x={t.x + 10} y={t.y + 40 + i * rowH} className={/PK|FK/.test(c) ? "erd-key" : undefined}>{c}</text>)}
          </g>
        ))}
      </svg>
      <Readout>{pick === "orders" ? T("orders: one row per order. Each order belongs to one customer and one store, and has one or more order_items.") : pick === "order_items" ? T("order_items: one row per product in an order, with the quantity and the price paid. Its key is the pair (order_id, product_id).") : pick === "customers" ? T("customers: one row per customer. A customer has many orders and many app events.") : pick === "stores" ? T("stores: one row per coffee shop, six cities. A store has many orders.") : pick === "products" ? T("products: the menu, with today's price. The price paid is kept in order_items.") : T("events: one row per action in the app, for funnels. Its customer_id is not enforced as a foreign key, as is common for tracking data.")}</Readout>
    </Figure>
  );
}

/* ---------- SQL: the order a query is evaluated in */
const ORDER_ROWS: Cell[][] = [[1001, "Jakarta", "completed", 32000], [1002, "Bandung", "cancelled", 25000], [1003, "Jakarta", "completed", 57000], [1004, "Surabaya", "completed", 28000], [1005, "Jakarta", "refunded", 35000], [1006, "Bandung", "completed", 64000], [1007, "Surabaya", "completed", 22000]];
const STEPS: { clause: string; text: string; show: () => { cols: string[]; rows: Cell[][]; dim?: number[] } }[] = [
  { clause: "FROM orders", text: "Start with every row of the table.", show: () => ({ cols: ["order_id", "city", "status", "amount"], rows: ORDER_ROWS }) },
  { clause: "WHERE status = 'completed'", text: "Keep only the rows that pass the condition. The others are gone before anything is counted.", show: () => ({ cols: ["order_id", "city", "status", "amount"], rows: ORDER_ROWS, dim: [1, 4] }) },
  { clause: "GROUP BY city", text: "Put the remaining rows into one group per city.", show: () => ({ cols: ["city", "rows in the group"], rows: [["Jakarta", "1001, 1003"], ["Surabaya", "1004, 1007"], ["Bandung", "1006"]] }) },
  { clause: "HAVING COUNT(*) >= 2", text: "Keep only the groups that pass. HAVING sees groups, so it can use COUNT and SUM; WHERE could not.", show: () => ({ cols: ["city", "rows in the group"], rows: [["Jakarta", "1001, 1003"], ["Surabaya", "1004, 1007"], ["Bandung", "1006"]], dim: [2] }) },
  { clause: "SELECT city, SUM(amount) AS revenue", text: "Now compute the output columns, one row per group. The alias revenue exists from here on.", show: () => ({ cols: ["city", "revenue"], rows: [["Jakarta", 89000], ["Surabaya", 50000]] }) },
  { clause: "ORDER BY revenue DESC", text: "Sort the result. ORDER BY comes after SELECT, which is why it can use the alias.", show: () => ({ cols: ["city", "revenue"], rows: [["Jakarta", 89000], ["Surabaya", 50000]] }) },
  { clause: "LIMIT 1", text: "Keep the first rows only.", show: () => ({ cols: ["city", "revenue"], rows: [["Jakarta", 89000], ["Surabaya", 50000]], dim: [1] }) },
];
export function QueryOrder() {
  const [i, setI] = useState(0);
  const s = STEPS[i];
  const shown = s.show();
  return (
    <Figure title="The order a query really runs in" caption="You write SELECT first, but the database starts at FROM. Knowing this order explains most SQL errors: WHERE cannot see aliases or totals, ORDER BY can.">
      <div className="viz-split">
        <ol className="clauses">
          {STEPS.map((x, k) => (
            <li key={k} className={k === i ? "on" : k < i ? "done" : undefined}>
              <button type="button" onClick={() => setI(k)} aria-current={k === i ? "step" : undefined}><span className="step-n">{k + 1}</span><code>{x.clause}</code></button>
            </li>
          ))}
        </ol>
        <div>
          <Mini cols={shown.cols} rows={shown.rows} dim={shown.dim} />
          <Readout>{T(s.text)}</Readout>
        </div>
      </div>
      <Controls>
        <Btn onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>Back</Btn>
        <Btn primary onClick={() => setI(Math.min(STEPS.length - 1, i + 1))} disabled={i === STEPS.length - 1}>Next step</Btn>
      </Controls>
    </Figure>
  );
}

/* ---------- SQL: NULL and three-valued logic */
const TV = ["TRUE", "FALSE", "NULL"] as const;
type V3 = (typeof TV)[number];
const and3 = (a: V3, b: V3): V3 => (a === "FALSE" || b === "FALSE" ? "FALSE" : a === "NULL" || b === "NULL" ? "NULL" : "TRUE");
const or3 = (a: V3, b: V3): V3 => (a === "TRUE" || b === "TRUE" ? "TRUE" : a === "NULL" || b === "NULL" ? "NULL" : "FALSE");
export function NullLogic() {
  const [op, setOp] = useState<"and" | "or">("and");
  const f = op === "and" ? and3 : or3;
  return (
    <Figure title="NULL means unknown, and logic has three values" caption="WHERE keeps a row only when the condition is TRUE. Unknown is not true, so a comparison with NULL drops the row. Look at which NULL cells still give a definite answer.">
      <Controls><Choice label="Operator" value={op} onChange={setOp} options={[["and", "AND"], ["or", "OR"]]} /></Controls>
      <table className="mini truth">
        <thead><tr><th scope="col">{op.toUpperCase()}</th>{TV.map((b) => <th key={b} scope="col">{b}</th>)}</tr></thead>
        <tbody>{TV.map((a) => <tr key={a}><th scope="row">{a}</th>{TV.map((b) => { const v = f(a, b); return <td key={b} className={`tv-${v.toLowerCase()}`}>{v}</td>; })}</tr>)}</tbody>
      </table>
      <Readout>{op === "and" ? T("FALSE AND anything is FALSE: one false part settles it, even when the other is unknown.") : T("TRUE OR anything is TRUE: one true part settles it, even when the other is unknown.")} {T("And NULL = NULL is NULL, not TRUE: test for missing values with IS NULL.")}</Readout>
    </Figure>
  );
}

/* ---------- SQL: grouping */
const SALES: [string, string, number][] = [["Jakarta", "coffee", 32000], ["Bandung", "food", 26000], ["Jakarta", "food", 22000], ["Surabaya", "coffee", 35000], ["Jakarta", "coffee", 28000], ["Bandung", "coffee", 25000], ["Surabaya", "coffee", 32000]];
export function GroupBy() {
  const [by, setBy] = useState<"city" | "category" | "both">("city");
  const [agg, setAgg] = useState<"count" | "sum" | "avg">("count");
  const keyOf = (r: (typeof SALES)[number]) => (by === "city" ? r[0] : by === "category" ? r[1] : `${r[0]} · ${r[1]}`);
  const groups = new Map<string, number[]>();
  for (const r of SALES) groups.set(keyOf(r), [...(groups.get(keyOf(r)) ?? []), r[2]]);
  const val = (xs: number[]) => (agg === "count" ? xs.length : agg === "sum" ? xs.reduce((a, b) => a + b, 0) : Math.round(xs.reduce((a, b) => a + b, 0) / xs.length));
  const keys = [...groups.keys()].sort();
  const palette = new Map(keys.map((k, i) => [k, i % 6]));
  return (
    <Figure wide title="GROUP BY: many rows in, one row per group out" caption="Every input row lands in exactly one group, and the aggregate turns each group into one number. Grouping by two columns makes a group for every combination that occurs.">
      <Controls>
        <Choice label="GROUP BY" value={by} onChange={setBy} options={[["city", "city"], ["category", "category"], ["both", "city, category"]]} />
        <Choice label="Aggregate" value={agg} onChange={setAgg} options={[["count", "COUNT(*)"], ["sum", "SUM(amount)"], ["avg", "AVG(amount)"]]} />
      </Controls>
      <div className="viz-split">
        <table className="mini">
          <thead><tr><th scope="col">city</th><th scope="col">category</th><th scope="col">amount</th></tr></thead>
          <tbody>{SALES.map((r, i) => <tr key={i} className={`g${palette.get(keyOf(r))}`}><td>{r[0]}</td><td>{r[1]}</td><td className="num">{r[2]}</td></tr>)}</tbody>
        </table>
        <table className="mini">
          <thead><tr><th scope="col">{by === "both" ? "city, category" : by}</th><th scope="col">{agg === "count" ? "COUNT(*)" : agg === "sum" ? "SUM(amount)" : "AVG(amount)"}</th></tr></thead>
          <tbody>{keys.map((k) => <tr key={k} className={`g${palette.get(k)}`}><td>{k}</td><td className="num">{val(groups.get(k)!)}</td></tr>)}</tbody>
        </table>
      </div>
      <Readout>{`${SALES.length} ${T("rows became")} ${keys.length} ${T("groups")}.`}</Readout>
    </Figure>
  );
}

/* ---------- SQL: join types */
const CUST: Cell[][] = [[1, "Ana"], [2, "Budi"], [3, "Citra"]];
const ORD: Cell[][] = [[501, 1, 32000], [502, 1, 25000], [503, 3, 28000], [504, 9, 35000]];
export function JoinTypes() {
  const [kind, setKind] = useState<"inner" | "left" | "right" | "full">("inner");
  const rows: Cell[][] = [];
  const matchedOrders = new Set<number>();
  for (const c of CUST) {
    const os = ORD.filter((o) => o[1] === c[0]);
    os.forEach((o) => matchedOrders.add(o[0] as number));
    if (os.length) os.forEach((o) => rows.push([c[0], c[1], o[0], o[2]]));
    else if (kind === "left" || kind === "full") rows.push([c[0], c[1], null, null]);
  }
  if (kind === "right" || kind === "full") for (const o of ORD) if (!matchedOrders.has(o[0] as number)) rows.push([null, null, o[0], o[2]]);
  const unmatchedC = CUST.filter((c) => !ORD.some((o) => o[1] === c[0])).map((c) => CUST.indexOf(c));
  const unmatchedO = ORD.filter((o) => !CUST.some((c) => c[0] === o[1])).map((o) => ORD.indexOf(o));
  const text: Record<typeof kind, string> = {
    inner: "INNER JOIN keeps only pairs that match. Budi (no orders) and order 504 (customer 9 does not exist) disappear.",
    left: "LEFT JOIN keeps every customer. Budi stays, with NULL where an order would be: that is how you find customers who never ordered.",
    right: "RIGHT JOIN keeps every order, even 504 whose customer is missing. Most people write it as a LEFT JOIN with the tables swapped.",
    full: "FULL JOIN keeps everything from both sides, filling the gaps with NULL. Useful for comparing two lists.",
  };
  return (
    <Figure wide title="Four ways to join customers and orders" caption="The join condition is customers.customer_id = orders.customer_id. Ana has two orders, so she appears twice: a join repeats a row once for every match.">
      <Controls><Choice label="Join" value={kind} onChange={setKind} options={[["inner", "INNER"], ["left", "LEFT"], ["right", "RIGHT"], ["full", "FULL"]]} /></Controls>
      <div className="join-grid">
        <Mini caption="customers" cols={["customer_id", "name"]} rows={CUST} dim={kind === "inner" || kind === "right" ? unmatchedC : []} />
        <Mini caption="orders" cols={["order_id", "customer_id", "amount"]} rows={ORD} dim={kind === "inner" || kind === "left" ? unmatchedO : []} />
        <Mini caption="result" cols={["c.customer_id", "name", "order_id", "amount"]} rows={rows} hi={rows.map((r, i) => (r.includes(null) ? i : -1)).filter((i) => i >= 0)} />
      </div>
      <Readout>{T(text[kind])} {`(${rows.length} ${T("rows")})`}</Readout>
    </Figure>
  );
}

/* ---------- SQL: window frames */
const DAYS: [string, number][] = [["Mon", 12], ["Tue", 15], ["Wed", 9], ["Thu", 18], ["Fri", 24], ["Sat", 30], ["Sun", 21]];
export function WindowFrame() {
  const [cur, setCur] = useState(3);
  const [frame, setFrame] = useState<"running" | "moving" | "whole">("running");
  const lo = frame === "running" ? 0 : frame === "moving" ? Math.max(0, cur - 2) : 0;
  const hi = frame === "whole" ? DAYS.length - 1 : cur;
  const inFrame = DAYS.slice(lo, hi + 1).map((d) => d[1]);
  const fnName = frame === "moving" ? "AVG" : "SUM";
  const value = frame === "moving" ? Math.round((inFrame.reduce((a, b) => a + b, 0) / inFrame.length) * 10) / 10 : inFrame.reduce((a, b) => a + b, 0);
  const clause: Record<typeof frame, string> = {
    running: "SUM(orders) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)",
    moving: "AVG(orders) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)",
    whole: "SUM(orders) OVER ()",
  };
  return (
    <Figure title="A window function looks at a frame of rows around each row" caption="Unlike GROUP BY, a window keeps every row and adds a value computed from its neighbours. Move the current row and watch the frame follow it.">
      <Controls>
        <Choice label="Frame" value={frame} onChange={setFrame} options={[["running", "Running total"], ["moving", "3-day average"], ["whole", "Whole table"]]} />
      </Controls>
      <p className="mono small"><code>{clause[frame]}</code></p>
      <table className="mini window">
        <thead><tr><th scope="col">day</th><th scope="col">orders</th><th scope="col">{fnName}</th></tr></thead>
        <tbody>
          {DAYS.map((d, i) => (
            <tr key={d[0]} className={i === cur ? "cur" : i >= lo && i <= hi ? "hi" : undefined} onClick={() => setCur(i)}>
              <td>{d[0]}</td><td className="num">{d[1]}</td><td className="num">{i === cur ? value : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Controls>
        <Btn onClick={() => setCur(Math.max(0, cur - 1))} disabled={cur === 0}>Previous row</Btn>
        <Btn primary onClick={() => setCur(Math.min(DAYS.length - 1, cur + 1))} disabled={cur === DAYS.length - 1}>Next row</Btn>
      </Controls>
      <Readout>{`${T("Current row")}: ${DAYS[cur][0]}. ${T("Frame")}: ${DAYS[lo][0]}–${DAYS[hi][0]} (${inFrame.length} ${T("rows")}) → ${fnName} = ${value}`}</Readout>
    </Figure>
  );
}

/* ---------- SQL: truncating dates into buckets */
const TIMES = ["2025-03-03 08:15", "2025-03-03 19:40", "2025-03-05 12:05", "2025-03-09 07:55", "2025-03-14 16:30", "2025-03-28 10:10", "2025-04-02 09:00", "2025-04-15 18:45"];
export function DateTrunc() {
  const [part, setPart] = useState<"day" | "week" | "month">("week");
  const trunc = (s: string) => {
    const d = new Date(s.replace(" ", "T") + ":00Z");
    if (part === "day") return s.slice(0, 10);
    if (part === "month") return s.slice(0, 7) + "-01";
    const back = (d.getUTCDay() + 6) % 7; // weeks start on Monday
    return new Date(d.getTime() - back * 86400000).toISOString().slice(0, 10);
  };
  const buckets = new Map<string, number>();
  for (const t of TIMES) buckets.set(trunc(t), (buckets.get(trunc(t)) ?? 0) + 1);
  return (
    <Figure title="date_trunc puts timestamps into buckets" caption="date_trunc rounds a timestamp down to the start of its day, week (a Monday) or month. Group by the truncated value and you get one row per period.">
      <Controls><Choice label="Bucket" value={part} onChange={setPart} options={[["day", "day"], ["week", "week"], ["month", "month"]]} /></Controls>
      <div className="viz-split">
        <Mini cols={["ordered_at", `date_trunc('${part}', ordered_at)`]} rows={TIMES.map((t) => [t, trunc(t)])} colHi={[1]} />
        <Mini cols={["period", "orders"]} rows={[...buckets.entries()]} />
      </div>
      <Readout>{`${TIMES.length} ${T("orders")} → ${buckets.size} ${T("periods")}`}</Readout>
    </Figure>
  );
}

