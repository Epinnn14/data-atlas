// Fails the build on broken lessons: bad front matter, unknown track, duplicate ids, exercises
// without a solution or tests, TeX that KaTeX cannot render, links to lessons that do not exist.
import katex from "katex";
import { readFileSync } from "node:fs";
import { loadLessons, loadProjects, loadTranslations } from "./load-lessons.mjs";

// the visual names are the keys of the table in src/viz/index.ts
const VIZ = new Set([...readFileSync(new URL("../src/viz/index.ts", import.meta.url), "utf8").matchAll(/^\s+"([\w-]+)": \[/gm)].map((m) => m[1]));

const { tracks, lessons } = loadLessons();
const projects = loadProjects();
const isProject = (l) => l.path.startsWith("projects/");
const problems = [];
const stages = projects.map((p) => p.stage);
if (stages.some((n, i) => n < 1 || n > 4 || stages.indexOf(n) !== i)) problems.push("projects/: at most one mini project per level, named N-*.md with N from 1 to 4");
const trackIds = new Set(tracks.map((t) => t.id));
const ids = new Set();
const translations = [...loadTranslations(undefined, lessons), ...loadTranslations(undefined, projects)];
// a translation must match its English lesson block for block, so progress and review keys line up
for (const t of translations) {
  const shape = (l) => l.blocks.filter((b) => b.type !== "md").map((b) => b.type === "exercise" ? `exercise:${b.id}` : b.type === "viz" ? `viz:${b.name}` : b.type === "example" ? `example:${b.lang}` : `quiz:${b.questions.map((q) => q.options.findIndex((o) => o.correct) + "/" + q.options.length).join(",")}`).join(" ");
  if (shape(t) !== shape(t.en)) problems.push(`${t.path}: exercises, visuals and quizzes (with the position of each right answer) must match ${t.en.path}\n    en: ${shape(t.en)}\n    id: ${shape(t)}`);
  if (t.formulas.length !== t.en.formulas.length) problems.push(`${t.path}: ${t.formulas.length} formulas, the English lesson has ${t.en.formulas.length}`);
  for (const b of t.blocks) if (b.type === "exercise" && b.lang === "python") {
    const tests = (b.tests.match(/^def test_/gm) ?? []).length;
    if (!b.checks) problems.push(`${t.path}: exercise ${b.id} has no ~~~checks block with the translated test names`);
    else if (b.checks.length !== tests) problems.push(`${t.path}: exercise ${b.id} lists ${b.checks.length} checks for ${tests} tests`);
  }
}
for (const l of [...lessons, ...projects, ...translations]) {
  const isTr = l.path.endsWith(".id.md");
  if (/\u2014/.test(JSON.stringify(l.blocks))) problems.push(`${l.path}: uses an em dash`);
  if (isTr) { checkText(l); continue; }
  if (!isProject(l) && !trackIds.has(l.track)) problems.push(`${l.path}: folder is not a track in tracks.json`);
  if (!isProject(l) && ids.has(l.id)) problems.push(`${l.path}: lesson id "${l.id}" is used twice`);
  ids.add(l.id);
  const exIds = new Set();
  for (const b of l.blocks) if (b.type === "exercise") {
    if (exIds.has(b.id)) problems.push(`${l.path}: exercise id "${b.id}" is used twice`);
    exIds.add(b.id);
    if (b.lang === "python" && !/def test_/.test(b.tests)) problems.push(`${l.path}: exercise ${b.id} has no test_ functions`);
    if (b.lang === "sql" && b.starter.trim() === b.solution.trim()) problems.push(`${l.path}: exercise ${b.id} starts with its solution`);
  }
  if (!l.blocks.some((b) => b.type === "exercise")) problems.push(`${l.path}: no exercise`);
  if (!l.blocks.some((b) => b.type === "quiz")) problems.push(`${l.path}: no quiz`);
  // every lesson has at least one visual, and every visual exists
  const viz = l.blocks.filter((b) => b.type === "viz");
  if (!viz.length && !isProject(l)) problems.push(`${l.path}: no visual (<!-- viz: name -->)`);
  for (const v of viz) if (!VIZ.has(v.name)) problems.push(`${l.path}: unknown visual "${v.name}"`);
  checkText(l);
}
function checkText(l) {
  const text = l.blocks.filter((b) => b.type !== "viz" && b.type !== "example").map((b) => b.type === "md" ? b.text : b.type === "exercise" ? b.prompt + " " + b.hints.join(" ") : b.questions.map((q) => [q.q, q.why, ...q.options.map((o) => o.text)].join(" ")).join(" ")).join("\n")
    .replace(/^~~~[\s\S]*?^~~~$/gm, "").replace(/^```[\s\S]*?^```$/gm, "").replace(/`[^`\n]*`/g, "");
  for (const m of text.matchAll(/\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$\n])+?)\$/g)) {
    const src = m[1] ?? m[2];
    try { katex.renderToString(src, { displayMode: !!m[1], throwOnError: true, strict: "ignore" }); }
    catch (e) { problems.push(`${l.path}: TeX error in "${src.slice(0, 60)}": ${e.message.split("\n")[0]}`); }
  }
  for (const m of text.matchAll(/\]\(#\/lesson\/([\w-]+)\)/g)) if (!lessons.some((x) => x.id === m[1])) problems.push(`${l.path}: link to unknown lesson ${m[1]}`);
}

if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
const ex = lessons.reduce((n, l) => n + l.blocks.filter((b) => b.type === "exercise").length, 0);
const qs = lessons.reduce((n, l) => n + l.blocks.filter((b) => b.type === "quiz").reduce((k, q) => k + q.questions.length, 0), 0);
const vz = lessons.reduce((n, l) => n + l.blocks.filter((b) => b.type === "viz").length, 0);
console.log(`content ok: ${lessons.length} lessons (${translations.filter((t) => !t.path.startsWith("projects/")).length} in Indonesian), ${projects.length} mini projects, ${vz} visuals, ${ex} exercises, ${qs} quiz questions, ${lessons.reduce((n, l) => n + l.formulas.length, 0)} formulas`);
