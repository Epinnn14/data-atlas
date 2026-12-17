// Visuals for the information systems and governance lessons.
import { useState } from "react";
import { Choice, Controls, Figure, Readout, T } from "./kit.tsx";

/* ---------- the levels of information systems */
const LEVELS = [
  { id: "eis", name: "Executive (EIS)", who: "Owners and directors", q: "Should we open a store in Makassar next year?", data: "A few company-wide numbers and trends, often with outside data." },
  { id: "dss", name: "Decision support (DSS)", who: "Managers and analysts", q: "What happens to profit if we raise coffee prices 5%?", data: "Models and what-if scenarios built on historical data." },
  { id: "mis", name: "Management (MIS)", who: "Store and area managers", q: "Which stores missed their sales target this month?", data: "Regular summary reports from the transaction data." },
  { id: "tps", name: "Transaction processing (TPS)", who: "Baristas and cashiers", q: "What did order 1042 contain, and was it paid?", data: "Every single sale, payment and stock movement, as it happens." },
];
export function IsPyramid() {
  const [pick, setPick] = useState("mis");
  const l = LEVELS.find((x) => x.id === pick)!;
  return (
    <Figure title="Information systems by level of the organisation" caption="Each level serves different people with different questions. Data flows upwards: the transactions recorded at the bottom are summarised for managers and modelled for decisions at the top.">
      <div className="pyramid" role="group" aria-label={T("Levels of information systems")}>
        {LEVELS.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={x.id === pick} onClick={() => setPick(x.id)} style={{ width: `${46 + i * 18}%` }}>{T(x.name)}</button>
        ))}
      </div>
      <Readout><strong>{T(l.who)}</strong>: “{T(l.q)}” {T(l.data)}</Readout>
    </Figure>
  );
}

/* ---------- integrating systems */
const SYSTEMS = ["Till (POS)", "Ordering app", "Accounting", "Stock", "CRM", "Warehouse"];
export function Integration() {
  const [mode, setMode] = useState<"p2p" | "hub">("p2p");
  const R = 110, cx = 300, cy = 140;
  const pts = SYSTEMS.map((_, i) => [cx + R * 1.9 * Math.cos((i / SYSTEMS.length) * 2 * Math.PI - Math.PI / 2), cy + R * Math.sin((i / SYSTEMS.length) * 2 * Math.PI - Math.PI / 2)]);
  const links = mode === "p2p" ? pts.flatMap((a, i) => pts.slice(i + 1).map((b) => [a, b])) : pts.map((a) => [a, [cx, cy]]);
  return (
    <Figure wide title="Connecting systems: every pair, or through one hub" caption="Six systems connected pair by pair need fifteen interfaces, each built and maintained separately. An ERP or an integration hub replaces them with one connection each, and one shared version of customers, products and stores.">
      <Controls><Choice label="Integration" value={mode} onChange={setMode} options={[["p2p", "Point to point"], ["hub", "Hub or ERP"]]} /></Controls>
      <svg className="viz-svg" viewBox="0 0 600 280" role="img" aria-label={T("Six systems and the connections between them")}>
        {links.map(([a, b], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="int-link" />)}
        {mode === "hub" && <g className="int-hub"><rect x={cx - 60} y={cy - 18} width={120} height={36} rx={8} /><text x={cx} y={cy + 5} textAnchor="middle">{T("Shared data")}</text></g>}
        {SYSTEMS.map((s, i) => <g key={s} className="int-node"><rect x={pts[i][0] - 58} y={pts[i][1] - 15} width={116} height={30} rx={6} /><text x={pts[i][0]} y={pts[i][1] + 5} textAnchor="middle">{T(s)}</text></g>)}
      </svg>
      <Readout>{`${links.length} ${T("interfaces to build and keep working")}`}</Readout>
    </Figure>
  );
}

/* ---------- a business process in swimlanes */
const LANES = ["Customer", "App", "Barista", "Till"];
const STEPS_ASIS = [
  { lane: 0, x: 0, text: "Queue and order" }, { lane: 3, x: 1, text: "Enter order" }, { lane: 0, x: 2, text: "Pay" },
  { lane: 2, x: 3, text: "Read paper ticket" }, { lane: 2, x: 4, text: "Make drink" }, { lane: 2, x: 5, text: "Call out name" }, { lane: 0, x: 6, text: "Collect" },
];
const STEPS_TOBE = [
  { lane: 0, x: 0, text: "Order and pay in app" }, { lane: 1, x: 1, text: "Send to barista screen" }, { lane: 2, x: 2, text: "Make drink" },
  { lane: 1, x: 3, text: "Notify customer" }, { lane: 0, x: 4, text: "Collect" },
];
export function ProcessFlow() {
  const [v, setV] = useState<"asis" | "tobe">("asis");
  const steps = v === "asis" ? STEPS_ASIS : STEPS_TOBE;
  const W = 640, laneH = 52, x0 = 90, dx = (W - x0 - 10) / 7;
  return (
    <Figure wide title="One process, before and after" caption="A swimlane diagram shows who does each step. The redesigned process removes the queue, the double entry at the till and the paper ticket: fewer hand-overs, fewer chances to make a mistake, and every step leaves data behind.">
      <Controls><Choice label="Process" value={v} onChange={setV} options={[["asis", "As-is"], ["tobe", "To-be"]]} /></Controls>
      <svg className="viz-svg lanes" viewBox={`0 0 ${W} ${LANES.length * laneH + 10}`} role="img" aria-label={T("Swimlane diagram of the ordering process")}>
        {LANES.map((l, i) => <g key={l}><rect x={0} y={i * laneH} width={W} height={laneH} className={i % 2 ? "lane alt" : "lane"} /><text x={8} y={i * laneH + 30} className="lane-name">{T(l)}</text></g>)}
        {steps.map((s, i) => {
          const x = x0 + s.x * dx, y = s.lane * laneH + 10;
          const next = steps[i + 1];
          return <g key={i}>
            {next && <line x1={x + dx - 12} y1={y + 16} x2={x0 + next.x * dx} y2={next.lane * laneH + 26} className="flow-edge" />}
            <rect x={x} y={y} width={dx - 12} height={32} rx={6} className="flow-step" />
            <text x={x + (dx - 12) / 2} y={y + 20} textAnchor="middle" className="flow-text">{T(s.text)}</text>
          </g>;
        })}
      </svg>
      <Readout>{v === "asis" ? T("7 steps and 5 hand-overs between people and systems.") : T("5 steps and 4 hand-overs, and the order is entered once, by the customer.")}</Readout>
    </Figure>
  );
}

/* ---------- waterfall and iterative development */
export function Sdlc() {
  const [v, setV] = useState<"waterfall" | "agile">("waterfall");
  const phases = ["Plan", "Analyse", "Design", "Build", "Test", "Deploy"];
  return (
    <Figure wide title="Building a system: in one pass, or in short cycles" caption="Both go through the same activities. Waterfall does each once, in order, and users see the system at the end. Iterative methods such as Scrum go through all of them every few weeks for a small slice, so users can correct the direction early.">
      <Controls><Choice label="Approach" value={v} onChange={setV} options={[["waterfall", "Waterfall"], ["agile", "Iterative (agile)"]]} /></Controls>
      {v === "waterfall" ? (
        <ol className="sdlc water">{phases.map((p, i) => <li key={p} style={{ marginLeft: `${i * 6}%` }}>{T(p)}</li>)}</ol>
      ) : (
        <div className="sdlc sprints">{[1, 2, 3, 4].map((n) => <div key={n} className="sprint"><strong>{T("Sprint")} {n}</strong><span>{phases.slice(1).map((p) => T(p)).join(" → ")}</span><em>{T("working slice shown to users")}</em></div>)}</div>
      )}
      <Readout>{v === "waterfall" ? T("Good when requirements are fixed and well understood, such as a regulatory report. Risky when they are not: a misunderstanding is found only at the end.") : T("Good when requirements will change as users see the system. Needs users who take part throughout.")}</Readout>
    </Figure>
  );
}

/* ---------- lineage */
const NODES = [
  { id: "till", label: "Till database", x: 10, y: 20 }, { id: "app", label: "App events", x: 10, y: 110 },
  { id: "raw_orders", label: "raw.orders", x: 170, y: 20 }, { id: "raw_events", label: "raw.events", x: 170, y: 110 },
  { id: "stg_orders", label: "stg_orders", x: 330, y: 20 }, { id: "fact_sales", label: "fact_sales", x: 330, y: 110 },
  { id: "dash", label: "Sales dashboard", x: 490, y: 20 }, { id: "funnel", label: "Funnel report", x: 490, y: 110 },
];
const EDGES: [string, string][] = [["till", "raw_orders"], ["app", "raw_events"], ["raw_orders", "stg_orders"], ["stg_orders", "fact_sales"], ["fact_sales", "dash"], ["raw_events", "funnel"], ["stg_orders", "funnel"]];
export function Lineage() {
  const [pick, setPick] = useState("stg_orders");
  const up = new Set<string>(), down = new Set<string>();
  const walk = (id: string, dir: "up" | "down", seen: Set<string>) => { for (const [a, b] of EDGES) { const [from, to] = dir === "down" ? [a, b] : [b, a]; if (from === id && !seen.has(to)) { seen.add(to); walk(to, dir, seen); } } };
  walk(pick, "up", up); walk(pick, "down", down);
  const p = (id: string) => NODES.find((n) => n.id === id)!;
  return (
    <Figure wide title="Lineage: where data comes from and where it goes" caption="Press a table. Upstream (to its left) is everything it is built from; downstream is everything that breaks or changes if it does. Lineage answers 'can I change this column?' and 'why is this dashboard wrong?'.">
      <svg className="viz-svg dag" viewBox="0 0 640 160" role="img" aria-label={T("Lineage graph from source systems to reports")}>
        {EDGES.map(([a, b]) => <line key={a + b} x1={p(a).x + 130} y1={p(a).y + 16} x2={p(b).x} y2={p(b).y + 16} className="dag-edge" />)}
        {NODES.map((n) => (
          <g key={n.id} className={`dag-node${n.id === pick ? " failed" : up.has(n.id) ? " up" : down.has(n.id) ? " blocked" : ""}`} role="button" tabIndex={0} aria-pressed={n.id === pick} aria-label={n.label}
             onClick={() => setPick(n.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick(n.id); } }}>
            <rect x={n.x} y={n.y} width={130} height={32} rx={6} /><text x={n.x + 65} y={n.y + 21} textAnchor="middle">{T(n.label)}</text>
          </g>
        ))}
      </svg>
      <Readout>{`${T("Upstream")}: ${[...up].map((x) => T(p(x).label)).join(", ") || "-"}. ${T("Downstream")}: ${[...down].map((x) => T(p(x).label)).join(", ") || "-"}.`}</Readout>
    </Figure>
  );
}

/* ---------- pseudonymisation */
const PEOPLE: [number, string, string, string, string][] = [[18, "Nanda Rahman", "0812 7731 0042", "Surabaya", "2024-07-05"], [77, "Eko Wijaya", "0813 2290 5518", "Jakarta", "2024-09-28"], [84, "Kartika Santoso", "0857 1104 9873", "Bandung", "2024-11-28"]];
export function Pseudonymise() {
  const [mode, setMode] = useState<"raw" | "pseudo" | "aggregate">("raw");
  return (
    <Figure wide title="Three ways to share customer data" caption="Raw data identifies people directly. Pseudonymised data replaces names with codes and hides contact details, but can still point to one person when combined with other data, so it is still personal data. Aggregates with enough people per group are much safer to share.">
      <Controls><Choice label="Share" value={mode} onChange={setMode} options={[["raw", "Raw"], ["pseudo", "Pseudonymised"], ["aggregate", "Aggregated"]]} /></Controls>
      {mode === "aggregate" ? (
        <table className="mini"><thead><tr><th>city</th><th>signup_year</th><th>customers</th></tr></thead><tbody><tr><td>Jakarta</td><td>2024</td><td className="num">17</td></tr><tr><td>Surabaya</td><td>2024</td><td className="num">11</td></tr><tr><td>Bandung</td><td>2024</td><td className="num">10</td></tr></tbody></table>
      ) : (
        <table className="mini"><thead><tr><th>{mode === "raw" ? "customer_id" : "customer_code"}</th><th>name</th><th>phone</th><th>city</th><th>signup_date</th></tr></thead>
          <tbody>{PEOPLE.map(([id, n, ph, c, d]) => <tr key={id}><td>{mode === "raw" ? id : ["a91f3c", "07be2d", "c4e810"][PEOPLE.findIndex((x) => x[0] === id)]}</td><td>{mode === "raw" ? n : <span className="null">removed</span>}</td><td>{mode === "raw" ? ph : `**** **** ${ph.slice(-4)}`}</td><td>{c}</td><td>{mode === "raw" ? d : d.slice(0, 7)}</td></tr>)}</tbody></table>
      )}
      <Readout>{mode === "raw" ? T("Names and phone numbers: personal data, to be shared only with those who need it, for a stated purpose.") : mode === "pseudo" ? T("No names, but a code per person, a partial phone and a signup month. Still personal data under UU PDP and GDPR: protect it the same way.") : T("Counts per city and year, no individuals. Check that no group is so small that it points to one person.")}</Readout>
    </Figure>
  );
}

/* ---------- role-based access */
const ROLES = ["Barista", "Store manager", "Analyst", "Data engineer"];
const RESOURCES = ["Own store's orders", "All orders", "Customer names and phones", "Warehouse tables (write)", "Salary data"];
const GRANT: Record<string, string[]> = {
  "Barista": ["Own store's orders"],
  "Store manager": ["Own store's orders"],
  "Analyst": ["Own store's orders", "All orders"],
  "Data engineer": ["Own store's orders", "All orders", "Warehouse tables (write)"],
};
export function RbacMatrix() {
  const [role, setRole] = useState("Analyst");
  return (
    <Figure wide title="Access by role, and least privilege" caption="Permissions are given to roles, and people are given roles. Each role gets only what its work needs: analysts read orders but not phone numbers, engineers can change warehouse tables, nobody here reads salaries.">
      <Controls><Choice label="Role" value={role} onChange={setRole} options={ROLES.map((r) => [r, r])} /></Controls>
      <table className="mini rbac">
        <thead><tr><th scope="col">{T("Resource")}</th>{ROLES.map((r) => <th key={r} scope="col" className={r === role ? "hi" : undefined}>{T(r)}</th>)}</tr></thead>
        <tbody>{RESOURCES.map((res) => <tr key={res}><th scope="row">{T(res)}</th>{ROLES.map((r) => <td key={r} className={r === role ? "hi" : undefined}>{GRANT[r].includes(res) ? "✓" : ""}</td>)}</tr>)}</tbody>
      </table>
      <Readout>{`${T(role)}: ${GRANT[role].length} ${T("of")} ${RESOURCES.length} ${T("resources")}.`}</Readout>
    </Figure>
  );
}
