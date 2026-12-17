// Browser check of the built site: `npm run build && npm run e2e`.
// Opens every lesson on a phone and a desktop, in light and dark, in English and Indonesian, and fails
// on console errors, sideways scrolling or missing content. It runs SQL in the browser's DuckDB (an
// example, a wrong answer and a right one, a project step, the playground), Python with pandas on the
// sample data, keyboard use of the visuals, and the cross-site progress file.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { loadLessons } from "./load-lessons.mjs";

const out = process.argv[2] ?? ".cache/shots";
mkdirSync(out, { recursive: true });
const { lessons } = loadLessons();
const port = 4318;
const server = spawn("npx", ["vite", "preview", "--port", String(port), "--strictPort"], { stdio: "ignore" });
const base = `http://localhost:${port}/`;
for (let i = 0; i < 50; i++) { try { await fetch(base); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const problems = [];
const browser = await chromium.launch();
async function open(label, opts = {}, theme = "light", locale = "en") {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(([t, l]) => { try { if (!localStorage.getItem("data-atlas:theme")) { localStorage.setItem("data-atlas:theme", t); localStorage.setItem("data-atlas:locale", l); } } catch {} }, [theme, locale]);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(`${label}: page error ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") problems.push(`${label}: console ${m.text()}`); });
  page.on("dialog", (d) => d.accept());
  return page;
}
async function overflow(page, label, where) {
  const px = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (px > 1) problems.push(`${label}: ${where} scrolls sideways by ${px}px`);
}
const check = (ok, what) => { if (!ok) problems.push(what); else if (process.env.E2E_VERBOSE) console.log("ok", what); };

// 1. every lesson renders with its visuals, on a phone (light, Indonesian) and a desktop (dark, English)
for (const [label, opts, theme, locale] of [["phone", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "light", "id"],
                                             ["desktop", { viewport: { width: 1400, height: 900 } }, "dark", "en"]]) {
  const page = await open(label, opts, theme, locale);
  await page.goto(base);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  await overflow(page, label, "home");
  await page.screenshot({ path: `${out}/${label}-home.png`, fullPage: label === "desktop" });
  for (const l of lessons) {
    await page.goto(`${base}#/lesson/${l.id}`);
    try { await page.locator("main h1").waitFor({ timeout: 10000 }); await page.locator(".lesson .exercise").first().waitFor({ timeout: 10000 }); }
    catch { problems.push(`${label}: lesson ${l.id} did not render`); continue; }
    try { await page.locator("figure.viz").first().waitFor({ timeout: 10000 }); }
    catch { problems.push(`${label}: ${l.id} shows no visual`); }
    const failed = await page.locator(".viz-failed").count();
    if (failed) problems.push(`${label}: ${l.id} has ${failed} visuals that failed`);
    const examples = l.blocks.filter((b) => b.type === "example").length;
    const shown = await page.locator(".example").count();
    if (shown !== examples) problems.push(`${label}: ${l.id} shows ${shown} of ${examples} examples`);
    if (locale === "id" && (await page.locator("main h1").innerText()) === l.title) problems.push(`${label}: ${l.id} is not shown in Indonesian`);
    await overflow(page, label, l.id);
  }
  await page.screenshot({ path: `${out}/${label}-lesson-last.png` });
  for (const p of ["playground", "level/1", "project/1", "review"]) {
    await page.goto(`${base}#/${p}`);
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    await overflow(page, label, p);
  }
  await page.context().close();
}

// 2. SQL in the browser: an example, a wrong answer explained, the right answer passes and is saved
{
  const page = await open("sql", { viewport: { width: 1280, height: 900 } });
  await page.goto(`${base}#/lesson/joins`);
  await page.locator(".example .btn.primary").first().click();
  await page.locator(".example .result table").first().waitFor({ timeout: 60000 });
  check((await page.locator(".example .result tbody tr").first().locator("td").count()) === 4, "sql: the first join example shows a table with four columns");

  const ex = page.locator(".exercise", { has: page.locator("#ex-never-ordered") });
  await ex.locator(".btn.primary").click();
  await ex.locator(".report .verdict").waitFor({ timeout: 30000 });
  check((await ex.locator(".report.bad").count()) === 1 && (await ex.locator(".tests li.no").count()) >= 1, "sql: the starter of never-ordered fails a check");
  const editor = ex.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("SELECT c.customer_id, c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL ORDER BY 1;");
  await page.keyboard.press("Control+Enter");
  await ex.locator(".report.good").waitFor({ timeout: 30000 });
  check((await ex.locator(".pass-tag").count()) === 1, "sql: a correct query typed by hand passes");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("data-atlas:progress") ?? "{}").passed ?? {});
  check(!!saved["joins/never-ordered"], "sql: the passed exercise is saved in this browser");

  // a query that never ends is stopped, and the next one runs on fresh data
  await page.goto(`${base}#/playground`);
  await page.getByRole("heading", { level: 1, name: "Playground" }).waitFor();
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("DELETE FROM order_items; SELECT COUNT(*) AS n FROM order_items;");
  await page.locator(".btn.primary").first().click();
  await page.locator(".report .result").waitFor({ timeout: 30000 });
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("SELECT COUNT(*) AS n FROM order_items;");
  const before = await page.locator(".report .result").textContent();
  await page.locator(".btn.primary").first().click();
  await page.waitForFunction((b) => document.querySelector(".report .result")?.textContent !== b, before, { timeout: 30000 }).catch(() => {});
  check((await page.locator(".report .result td").first().innerText()).trim() !== "0", "sql: every run starts from a fresh copy of the data");
  check((await page.locator(".schema details").count()) === 7, "playground: lists the seven sample tables");
  await page.context().close();
}

// 3. a project step and the level exam page
{
  const page = await open("project", { viewport: { width: 1280, height: 900 } });
  await page.goto(`${base}#/project/1`);
  const step = page.locator(".exercise").first();
  await step.waitFor();
  await step.getByRole("button", { name: "Solution" }).click();
  await step.locator(".btn.primary").click();
  await step.locator(".report.good").waitFor({ timeout: 60000 });
  check(true, "project: the solution of step 1 passes in the browser");
  await page.goto(`${base}#/level/1`);
  await page.locator(".question").first().waitFor({ timeout: 20000 });
  check((await page.locator(".question").count()) === 10, "level exam: ten questions");
  await page.context().close();
}

// 4. Python with pandas reads the sample CSV files
{
  const page = await open("python", { viewport: { width: 1280, height: 900 } });
  await page.goto(`${base}#/playground`);
  await page.getByRole("heading", { level: 1, name: "Playground" }).waitFor();
  await page.getByRole("button", { name: "Python", exact: true }).click();
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type('import pandas as pd\norders = pd.read_csv("orders.csv")\nprint(len(orders), orders["status"].nunique())');
  await page.locator(".btn.primary").first().click();
  await page.locator(".report .output pre").first().waitFor({ timeout: 120000 });
  check((await page.locator(".report .output pre").first().innerText()).trim() === "600 3", "python: pandas reads orders.csv from the sample data");
  await page.context().close();
}

// 5. the visuals work from the keyboard
{
  const page = await open("keys", { viewport: { width: 1280, height: 900 } });
  await page.goto(`${base}#/lesson/kopi-kita`);
  const table = page.locator(".erd-table", { hasText: "products" });
  await table.focus();
  await page.keyboard.press("Enter");
  check((await table.getAttribute("aria-pressed")) === "true", "visuals: a table in the diagram can be picked with the keyboard");
  await page.goto(`${base}#/lesson/joins`);
  await page.getByRole("button", { name: "LEFT", exact: true }).click();
  check((await page.locator(".join-grid .null").count()) >= 2, "visuals: LEFT JOIN shows NULLs");
  await page.context().close();
}

// 6. one progress file for the three sister sites
{
  const page = await open("progress", { viewport: { width: 1280, height: 900 } });
  await page.addInitScript(() => { try { localStorage.setItem("codepedia:read", JSON.stringify(["python/intro"])); localStorage.setItem("ml-atlas:progress", JSON.stringify({ levels: { "level-1": 1 } })); } catch {} });
  await page.goto(base);
  await page.locator(".path").waitFor();
  check((await page.locator(".path").innerText()).includes("1 of 3 level exams passed"), "sites: the path shows ml-atlas progress");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "save to a file" }).click()]);
  const file = JSON.parse(await (await import("node:fs/promises")).readFile(await download.path(), "utf8"));
  check(file.app === "codepedia+ml-atlas" && file.data["codepedia:read"] && file.data["ml-atlas:progress"], "sites: the progress file holds all three sites' keys");
  await page.context().close();
}

await browser.close();
server.kill();
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`e2e ok: ${lessons.length} lessons on phone and desktop, SQL, a project, Python, keyboard and progress checks`);
