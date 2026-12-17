// Visuals for the data analyst lessons: pandas next to SQL, distributions, sampling, A/B tests,
// cohorts and choosing a chart.
import { useMemo, useState } from "react";
import { Axes, Btn, Choice, Controls, Figure, Readout, rng, scale, Slider, Svg, T } from "./kit.tsx";

/* ---------- the same question in SQL and in pandas */
const PAIRS: { id: string; label: string; sql: string; pandas: string }[] = [
  { id: "filter", label: "Filter", sql: "SELECT *\nFROM orders\nWHERE status = 'completed';", pandas: "orders[orders[\"status\"] == \"completed\"]" },
  { id: "columns", label: "Columns", sql: "SELECT order_id, payment\nFROM orders;", pandas: "orders[[\"order_id\", \"payment\"]]" },
  { id: "group", label: "Group", sql: "SELECT payment, COUNT(*) AS orders\nFROM orders\nGROUP BY payment;", pandas: "orders.groupby(\"payment\").size()\n# or .agg(orders=(\"order_id\", \"count\"))" },
  { id: "join", label: "Join", sql: "SELECT *\nFROM orders o\nJOIN stores s USING (store_id);", pandas: "orders.merge(stores, on=\"store_id\")" },
  { id: "sort", label: "Sort", sql: "SELECT *\nFROM products\nORDER BY price DESC\nLIMIT 5;", pandas: "products.sort_values(\"price\", ascending=False).head(5)" },
  { id: "new", label: "New column", sql: "SELECT *, quantity * unit_price AS line_total\nFROM order_items;", pandas: "items.assign(line_total=items[\"quantity\"] * items[\"unit_price\"])" },
];
export function SqlPandas() {
  const [id, setId] = useState("group");
  const p = PAIRS.find((x) => x.id === id)!;
  return (
    <Figure wide title="The same question in SQL and in pandas" caption="pandas methods map almost one to one onto SQL clauses. If you can say it in SQL, you can say it in pandas, and the other way round.">
      <Controls><Choice label="Operation" value={id} onChange={setId} options={PAIRS.map((x) => [x.id, x.label])} /></Controls>
      <div className="code-pair">
        <div><p className="mini-cap">SQL</p><pre><code>{p.sql}</code></pre></div>
        <div><p className="mini-cap">pandas</p><pre><code>{p.pandas}</code></pre></div>
      </div>
    </Figure>
  );
}

/* ---------- a distribution: mean, median and the effect of a long tail */
export function Distribution() {
  const [tail, setTail] = useState(0.4);
  const values = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 400 }, () => {
      const base = 30 + 12 * r.normal();
      return Math.max(5, r.next() < tail ? base + 60 + 50 * r.next() * r.next() * 4 : base);
    });
  }, [tail]);
  const sorted = [...values].sort((a, b) => a - b);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const median = sorted[Math.floor(sorted.length / 2)];
  const bins = Array.from({ length: 30 }, () => 0);
  for (const v of values) bins[Math.min(29, Math.floor(v / 10))]++;
  const s = scale(0, 300, 0, Math.max(...bins) * 1.1, 520, 260);
  return (
    <Figure title="Mean, median and a long tail" caption="Order values have a long right tail: a few big orders. Each one pulls the mean up, while the median, the middle value, hardly moves. For skewed data, report the median, or both.">
      <Svg s={s} label={T("Histogram of order values with the mean and the median marked")}>
        <Axes s={s} xs={[0, 50, 100, 150, 200, 250, 300]} xl={T("order value (thousand rupiah)")} yl={T("orders")} />
        {bins.map((n, i) => <rect key={i} className="bar" x={s.x(i * 10) + 1} y={s.y(n)} width={s.x(10) - s.x(0) - 2} height={s.y(0) - s.y(n)} />)}
        <line className="mark-line mean" x1={s.x(mean)} x2={s.x(mean)} y1={s.y(0)} y2={s.m.t} />
        <line className="mark-line median" x1={s.x(median)} x2={s.x(median)} y1={s.y(0)} y2={s.m.t} />
        <text className="mark-text mean" x={s.x(mean) + 4} y={s.m.t + 12}>{T("mean")}</text>
        <text className="mark-text median" x={s.x(median) - 4} y={s.m.t + 12} textAnchor="end">{T("median")}</text>
      </Svg>
      <Controls><Slider label="Share of big orders" value={tail} min={0} max={0.6} step={0.05} onChange={setTail} show={(v) => `${Math.round(v * 100)}%`} /></Controls>
      <Readout>{`${T("mean")} ${mean.toFixed(1)} · ${T("median")} ${median.toFixed(1)} · ${T("difference")} ${(mean - median).toFixed(1)}`}</Readout>
    </Figure>
  );
}

/* ---------- confidence intervals: most of them catch the true value */
export function CiSampling() {
  const [n, setN] = useState(30);
  const [seed, setSeed] = useState(1);
  const TRUE = 72;
  const intervals = useMemo(() => {
    const r = rng(seed * 101 + n);
    return Array.from({ length: 40 }, () => {
      const xs = Array.from({ length: n }, () => Math.max(1, TRUE + 50 * r.normal()));
      const m = xs.reduce((a, b) => a + b, 0) / n;
      const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1));
      const half = 1.96 * sd / Math.sqrt(n);
      return { lo: m - half, hi: m + half, m };
    });
  }, [n, seed]);
  const hits = intervals.filter((c) => c.lo <= TRUE && TRUE <= c.hi).length;
  const s = scale(20, 124, 0, 41, 520, 300, { l: 20, r: 14, t: 10, b: 32 });
  return (
    <Figure title="Forty samples, forty confidence intervals" caption="Each line is the 95% interval from one random sample of orders. About 95% of them contain the true average (the dashed line); the others miss. Bigger samples give narrower intervals, not more certain ones.">
      <Svg s={s} label={T("Forty confidence intervals around the true mean")}>
        <Axes s={s} xs={[30, 50, 72, 90, 110]} xl={T("average order value (thousand rupiah)")} />
        <line className="mark-line truth" x1={s.x(TRUE)} x2={s.x(TRUE)} y1={s.y(0)} y2={s.y(41)} />
        {intervals.map((c, i) => {
          const hit = c.lo <= TRUE && TRUE <= c.hi;
          return <g key={i} className={hit ? "ci hit" : "ci miss"}><line x1={s.x(c.lo)} x2={s.x(c.hi)} y1={s.y(i + 1)} y2={s.y(i + 1)} /><circle cx={s.x(c.m)} cy={s.y(i + 1)} r={2.4} /></g>;
        })}
      </Svg>
      <Controls>
        <Slider label="Sample size" value={n} min={10} max={300} step={10} onChange={setN} />
        <Btn onClick={() => setSeed(seed + 1)}>New samples</Btn>
      </Controls>
      <Readout>{`${hits} ${T("of 40 intervals contain the true average")}`}</Readout>
    </Figure>
  );
}

/* ---------- an A/B test: the same difference, significant or not depending on the sample size */
function normCdf(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
export function AbTest() {
  const [n, setN] = useState(400);
  const [lift, setLift] = useState(2);
  const pa = 0.2, pb = 0.2 + lift / 100;
  const pool = (pa + pb) / 2;
  const se = Math.sqrt(pool * (1 - pool) * (2 / n));
  const z = (pb - pa) / se;
  const p = 2 * (1 - normCdf(Math.abs(z)));
  return (
    <Figure title="Is the new checkout button better?" caption="Version A converts 20% of visitors. Version B converts a little more. Whether the difference is convincing depends on the size of the difference and on how many visitors each version saw.">
      <div className="ab-bars">
        {[["A", pa], ["B", pb]].map(([k, v]) => (
          <div key={k as string} className="ab-row"><span>{T("Version")} {k}</span><span className="ab-track"><span style={{ width: `${(v as number) * 250}%` }} /></span><span className="num">{((v as number) * 100).toFixed(1)}%</span></div>
        ))}
      </div>
      <Controls>
        <Slider label="Visitors per version" value={n} min={100} max={10000} step={100} onChange={setN} />
        <Slider label="Difference" value={lift} min={0} max={6} step={0.5} onChange={setLift} show={(v) => `+${v} pp`} />
      </Controls>
      <Readout>{`z = ${z.toFixed(2)}, p = ${p < 0.001 ? "< 0.001" : p.toFixed(3)}. `}{p < 0.05 ? T("Below 0.05: a difference this large would rarely appear by chance alone.") : T("Above 0.05: chance alone could easily produce a difference like this.")}</Readout>
    </Figure>
  );
}

/* ---------- a cohort table */
const COHORTS: [string, number, number[]][] = [["Jan", 40, [100, 55, 42, 38, 35, 33]], ["Feb", 35, [100, 51, 40, 34, 31]], ["Mar", 52, [100, 60, 47, 41]], ["Apr", 48, [100, 58, 45]], ["May", 44, [100, 62]], ["Jun", 50, [100]]];
export function CohortGrid() {
  const [show, setShow] = useState<"pct" | "count">("pct");
  return (
    <Figure wide title="A cohort table: who is still buying, months later" caption="Each row is the customers who first bought in that month; each column is a month later. Read across a row to see one group fade, read down a column to see whether newer groups stay longer.">
      <Controls><Choice label="Show" value={show} onChange={setShow} options={[["pct", "% still buying"], ["count", "customers"]]} /></Controls>
      <div className="result-scroll">
        <table className="mini cohort">
          <thead><tr><th scope="col">{T("first month")}</th><th scope="col">{T("size")}</th>{[0, 1, 2, 3, 4, 5].map((m) => <th key={m} scope="col">+{m}</th>)}</tr></thead>
          <tbody>
            {COHORTS.map(([name, size, pct]) => (
              <tr key={name}><th scope="row">{name}</th><td className="num">{size}</td>
                {[0, 1, 2, 3, 4, 5].map((m) => pct[m] === undefined ? <td key={m} /> : (
                  <td key={m} className="num heat" style={{ background: `color-mix(in srgb, var(--accent) ${Math.round(pct[m] * 0.7)}%, var(--surface))`, color: pct[m] > 60 ? "var(--on-accent)" : undefined }}>
                    {show === "pct" ? `${pct[m]}%` : Math.round(size * pct[m] / 100)}
                  </td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

/* ---------- one table, four charts */
const MONTHS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CITY: [string, number[]][] = [["Jakarta", [16, 21, 17, 13, 18, 11]], ["Surabaya", [10, 14, 12, 9, 12, 8]], ["Bandung", [8, 10, 9, 7, 10, 6]]];
export function ChartChoice() {
  const [kind, setKind] = useState<"line" | "bar" | "stacked" | "pie">("line");
  const s = scale(0, 5, 0, kind === "stacked" ? 50 : 24, 520, 260);
  const colors = ["c0", "c1", "c2"];
  const verdict: Record<typeof kind, string> = {
    line: "Good for change over time: each city's trend is easy to follow, and the lines share one scale.",
    bar: "Good for comparing cities in each month, but the trend over time is harder to see than with lines.",
    stacked: "Shows the total per month well, but only the bottom city can be compared month to month: the others float.",
    pie: "Shows the share of one total, and nothing over time. Angles are hard to compare; most pies are better as a sorted bar chart.",
  };
  const totals = CITY.map(([, v]) => v.reduce((a, b) => a + b, 0));
  const all = totals.reduce((a, b) => a + b, 0);
  let angle = 0;
  return (
    <Figure wide title="One table, four charts" caption="Revenue per city per month (million rupiah). The data is the same in every chart; what changes is which question is easy to answer.">
      <Controls><Choice label="Chart" value={kind} onChange={setKind} options={[["line", "Line"], ["bar", "Grouped bars"], ["stacked", "Stacked bars"], ["pie", "Pie"]]} /></Controls>
      {kind === "pie" ? (
        <svg className="viz-svg" viewBox="0 0 520 260" role="img" aria-label={T("Pie chart of each city's share of revenue")}>
          {CITY.map(([name], i) => {
            const a0 = angle, a1 = angle + (totals[i] / all) * Math.PI * 2;
            angle = a1;
            const p = (a: number) => [260 + 110 * Math.sin(a), 130 - 110 * Math.cos(a)];
            const [x0, y0] = p(a0), [x1, y1] = p(a1), [tx, ty] = [260 + 70 * Math.sin((a0 + a1) / 2), 130 - 70 * Math.cos((a0 + a1) / 2)];
            return <g key={name} className={`series ${colors[i]}`}><path d={`M260,130 L${x0},${y0} A110,110 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1} Z`} /><text x={tx} y={ty} textAnchor="middle" className="on-fill">{name}</text></g>;
          })}
        </svg>
      ) : (
        <Svg s={s} label={T("Revenue per city per month")}>
          <Axes s={s} xs={[0, 1, 2, 3, 4, 5]} fx={(v) => MONTHS[v]} ys={kind === "stacked" ? [0, 10, 20, 30, 40, 50] : [0, 5, 10, 15, 20]} />
          {kind === "line" && CITY.map(([name, v], i) => <g key={name} className={`series ${colors[i]}`}><polyline fill="none" points={v.map((y, x) => `${s.x(x)},${s.y(y)}`).join(" ")} /><text x={s.x(5) + 4} y={s.y(v[5]) + 4}>{name}</text></g>)}
          {kind === "bar" && CITY.map(([name, v], i) => <g key={name} className={`series ${colors[i]}`}>{v.map((y, x) => <rect key={x} x={s.x(x) - 24 + i * 16} y={s.y(y)} width={14} height={s.y(0) - s.y(y)} />)}</g>)}
          {kind === "stacked" && MONTHS.map((_, x) => { let base = 0; return <g key={x}>{CITY.map(([name, v], i) => { const y0 = base; base += v[x]; return <rect key={name} className={`series ${colors[i]}`} x={s.x(x) - 18} y={s.y(base)} width={36} height={s.y(y0) - s.y(base)} />; })}</g>; })}
        </Svg>
      )}
      <p className="legend">{CITY.map(([name], i) => <span key={name} className={`key ${colors[i]}`}>{name}</span>)}</p>
      <Readout>{T(verdict[kind])}</Readout>
    </Figure>
  );
}

/* ---------- three ways to handle missing values, and what they do to the numbers */
const SPEND: (number | null)[] = [32, 28, null, 95, 60, null, 41, null, 35, 120];
export function MissingValues() {
  const [how, setHow] = useState<"keep" | "drop" | "zero" | "mean">("keep");
  const known = SPEND.filter((v): v is number => v !== null);
  const mean = known.reduce((a, b) => a + b, 0) / known.length;
  const shown = SPEND.map((v) => (v !== null ? v : how === "zero" ? 0 : how === "mean" ? Math.round(mean) : null));
  const rows = how === "drop" ? shown.filter((v) => v !== null) : shown;
  const used = rows.filter((v): v is number => v !== null);
  const m = used.reduce((a, b) => a + b, 0) / used.length;
  const sd = Math.sqrt(used.reduce((a, b) => a + (b - m) ** 2, 0) / (used.length - 1));
  const note: Record<typeof how, string> = {
    keep: "Kept as missing: the mean and spread use the 7 known values, and you can say 3 are unknown.",
    drop: "Dropped: the same numbers as keeping them, but the 3 customers vanish from every later count.",
    zero: "Filled with 0: the mean falls, because unknown became 'spent nothing'. Only right when missing really means zero.",
    mean: "Filled with the mean: the mean is unchanged, but the spread shrinks, so the data looks more certain than it is.",
  };
  return (
    <Figure title="Missing values: keep, drop or fill?" caption="Spend of ten customers (thousand rupiah), three unknown. Every choice changes the numbers you report.">
      <Controls><Choice label="Missing values" value={how} onChange={setHow} options={[["keep", "Keep"], ["drop", "Drop rows"], ["zero", "Fill with 0"], ["mean", "Fill with mean"]]} /></Controls>
      <table className="mini"><tbody><tr>{rows.map((v, i) => <td key={i} className="num">{v === null ? <span className="null">NaN</span> : v}</td>)}</tr></tbody></table>
      <Readout>{`${T("rows")} ${rows.length} · ${T("mean")} ${m.toFixed(1)} · ${T("standard deviation")} ${sd.toFixed(1)}. `}{T(note[how])}</Readout>
    </Figure>
  );
}

/* ---------- a chart makeover: the same numbers, before and after */
const PRODUCT_REV: [string, number][] = [["Coffee Beans 250g", 7.5], ["Cold Brew", 3.6], ["Es Kopi Susu", 3.1], ["Nasi Goreng", 3.1], ["Matcha Latte", 3.0], ["Chocolate", 2.8], ["Cappuccino", 2.6], ["Cafe Latte", 2.5]];
export function ChartMakeover() {
  const [after, setAfter] = useState(false);
  const data = after ? [...PRODUCT_REV].sort((a, b) => b[1] - a[1]) : [...PRODUCT_REV].sort((a, b) => a[0].localeCompare(b[0]));
  const W = 520, H = 260;
  return (
    <Figure title="A chart makeover" caption="Before: alphabetical bars, a cut-off axis that makes small gaps look huge, decoration and no message. After: sorted, starting at zero, one highlight, and a title that says what to see.">
      <Controls><Choice label="Version" value={after ? "after" : "before"} onChange={(v) => setAfter(v === "after")} options={[["before", "Before"], ["after", "After"]]} /></Controls>
      <svg className="viz-svg makeover" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={after ? T("Sorted horizontal bar chart of revenue per product, beans highlighted") : T("Cluttered vertical bar chart of revenue per product")}>
        {after ? (
          <g>
            <text x={10} y={18} className="chart-title">{T("Beans earn twice as much as any drink")}</text>
            {data.map(([name, v], i) => {
              const x0 = 140, w = (v / 8) * (W - x0 - 40);
              return <g key={name}><text x={x0 - 6} y={42 + i * 26} textAnchor="end" className="tick-label">{name}</text>
                <rect x={x0} y={30 + i * 26} width={w} height={17} className={i === 0 ? "bar hi" : "bar"} />
                <text x={x0 + w + 5} y={43 + i * 26} className="tick-label">{v.toFixed(1)}</text></g>;
            })}
          </g>
        ) : (
          <g>
            <rect x={0} y={0} width={W} height={H} className="busy-bg" />
            <text x={W / 2} y={20} textAnchor="middle" className="chart-title">{T("Revenue")}</text>
            {[0, 1, 2, 3].map((k) => <line key={k} x1={40} x2={W - 10} y1={60 + k * 50} y2={60 + k * 50} className="busy-grid" />)}
            {data.map(([name, v], i) => {
              const base = 2.2, h = ((v - base) / (8 - base)) * 180;
              return <g key={name}><rect x={50 + i * 58} y={210 - h} width={40} height={h} className={`series c${i % 3}`} />
                <text x={70 + i * 58} y={228} textAnchor="end" transform={`rotate(-35 ${70 + i * 58} 228)`} className="tick-label">{name}</text></g>;
            })}
            <text x={36} y={214} textAnchor="end" className="tick-label">2.2</text>
          </g>
        )}
      </svg>
    </Figure>
  );
}

/* ---------- a dashboard: everything at once, or what matters first */
export function DashboardSketch() {
  const [focused, setFocused] = useState(true);
  return (
    <Figure wide title="Two dashboards with the same data" caption="A good dashboard answers its main question in five seconds: the few numbers that matter, each compared with something, at the top; the detail below. The cluttered one shows everything with the same weight, so nothing stands out.">
      <Controls><Choice label="Layout" value={focused ? "focused" : "cluttered"} onChange={(v) => setFocused(v === "focused")} options={[["focused", "Focused"], ["cluttered", "Cluttered"]]} /></Controls>
      {focused ? (
        <div className="dash">
          <div className="kpi"><span>{T("Revenue, December")}</span><strong>2.86 M</strong><em className="down">−40% {T("vs November")}</em></div>
          <div className="kpi"><span>{T("Completed orders")}</span><strong>45</strong><em className="down">−37%</em></div>
          <div className="kpi"><span>{T("Average order")}</span><strong>63 600</strong><em className="down">−5%</em></div>
          <div className="kpi"><span>{T("Active customers")}</span><strong>34</strong><em className="down">−21%</em></div>
          <div className="panel wide">{T("Revenue per month, 2025 (line)")}</div>
          <div className="panel">{T("Revenue per store (sorted bars)")}</div>
          <div className="panel">{T("Top products")}</div>
        </div>
      ) : (
        <div className="dash busy">
          {["Revenue", "Orders", "Customers", "Products", "Payments", "Stores", "Events", "Hours", "Weekdays", "Cities", "Channels", "Devices"].map((x, i) => <div key={x} className="panel">{T(x)} {["(pie)", "(3D bars)", "(gauge)", "(table)"][i % 4]}</div>)}
        </div>
      )}
    </Figure>
  );
}
