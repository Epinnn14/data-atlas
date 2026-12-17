import { lazy, Suspense, useEffect, useState } from "react";
import { getLocale, setLocale, tr } from "./lib/i18n.ts";
import { usePyStatus } from "./py/runner.ts";
import { useSqlStatus, warmUpSql } from "./sql/runner.ts";
import Home from "./pages/Home.tsx";
const LessonPage = lazy(() => import("./pages/LessonPage.tsx"));
const Formulas = lazy(() => import("./pages/Formulas.tsx"));
const Playground = lazy(() => import("./pages/Playground.tsx"));
const LevelExam = lazy(() => import("./pages/LevelExam.tsx"));
const Review = lazy(() => import("./pages/Review.tsx"));
const Project = lazy(() => import("./pages/Project.tsx"));
import { STAGES } from "./lib/levels.ts";
import Search from "./components/Search.tsx";
import { formulas, lessonById, PROJECTS } from "./content.ts";
import { CODEPEDIA, ML_ATLAS } from "./lib/codepedia.ts";
import Footer from "./components/Footer.tsx";

function useRoute(): string[] {
  const read = () => window.location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const [r, setR] = useState(read);
  useEffect(() => {
    const on = () => { setR(read()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return r;
}

type Theme = "light" | "dark";
function useTheme(): [Theme, () => void] {
  const sys = () => (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const [t, setT] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) || sys());
  useEffect(() => {
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#15171b" : "#f6f4ee");
  }, [t]);
  return [t, () => {
    const next = t === "dark" ? "light" : "dark";
    try { localStorage.setItem("data-atlas:theme", next); } catch { /* ignore */ }
    setT(next);
  }];
}

function EngineBadge() {
  const [sql, sqlWhy] = useSqlStatus();
  const [py, pyWhy] = usePyStatus();
  const words = (name: string, s: string) => ({
    idle: tr(`${name} not started`, `${name} belum menyala`), loading: tr(`Starting ${name}…`, `Menyalakan ${name}…`), ready: tr(`${name} ready`, `${name} siap`),
    running: tr("Running…", "Menjalankan…"), failed: tr(`${name} failed to start`, `${name} gagal menyala`),
  } as Record<string, string>)[s];
  // Python only shows once it was started; SQL is what most lessons use
  const [name, s, why] = py !== "idle" && (py === "running" || py === "loading" || sql === "idle") ? ["Python", py, pyWhy] : ["DuckDB", sql, sqlWhy];
  return (
    <span className={`py-badge ${s}`} title={s === "failed" ? why : tr("SQL and Python run inside your browser, nothing is sent anywhere.", "SQL dan Python berjalan di dalam browsermu, tidak ada yang dikirim ke mana pun.")}>
      <span className="dot" aria-hidden="true" />{words(name, s)}
    </span>
  );
}

export default function App() {
  const route = useRoute();
  const [theme, toggle] = useTheme();
  const page = route[0] ?? "";
  // start DuckDB as soon as a page with queries is open; Python starts on its first run
  useEffect(() => { if (page === "lesson" || page === "playground" || page === "level" || page === "project") warmUpSql().catch(() => {}); }, [page]);

  let body;
  if (page === "lesson" && route[1] && lessonById.has(route[1])) body = <LessonPage key={route[1]} meta={lessonById.get(route[1])!} />;
  else if (page === "level" && STAGES.some((s) => String(s.n) === route[1])) body = <LevelExam key={route[1]} stage={STAGES.find((s) => String(s.n) === route[1])!} />;
  else if (page === "formulas") body = <Formulas />;
  else if (page === "review") body = <Review />;
  else if (page === "project" && PROJECTS.some((x) => String(x.stage) === route[1])) body = <Project key={route[1]} project={PROJECTS.find((x) => String(x.stage) === route[1])!} />;
  else if (page === "playground") body = <Playground />;
  else if (page === "" ) body = <Home />;
  else body = (
    <main id="main" className="page narrow">
      <h1>{tr("Page not found", "Halaman tidak ditemukan")}</h1>
      <p>{tr("There is nothing at this address.", "Tidak ada apa pun di alamat ini.")} <a href="#/">{tr("Go to the curriculum", "Ke kurikulum")}</a>.</p>
    </main>
  );

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>{tr("Skip to content", "Langsung ke isi")}</a>
      <header className="top">
        <a className="brand" href="#/" aria-label={tr("Data Atlas, home", "Data Atlas, beranda")}>
          <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><rect width="32" height="32" rx="6" fill="var(--accent)" /><g fill="var(--on-accent)"><rect x="7" y="8" width="18" height="3.2" rx="1.2" /><rect x="7" y="14.4" width="12" height="3.2" rx="1.2" /><rect x="7" y="20.8" width="15" height="3.2" rx="1.2" /></g></svg>
          <span>Data Atlas</span>
        </a>
        <nav aria-label={tr("Main", "Utama")}>
          <a href="#/" aria-current={page === "" || page === "lesson" ? "page" : undefined}>{tr("Curriculum", "Kurikulum")}</a>
          {formulas().length > 0 && <a href="#/formulas" aria-current={page === "formulas" ? "page" : undefined}>{tr("Formulas", "Rumus")}</a>}
          <a href="#/playground" aria-current={page === "playground" ? "page" : undefined}>Playground</a>
          <a className="site-jump" href={CODEPEDIA} aria-label={tr("codepedia: learn Python", "codepedia: belajar Python")}>codepedia</a>
          <a className="site-jump" href={ML_ATLAS} aria-label={tr("ml-atlas: machine learning", "ml-atlas: machine learning")}>ml-atlas</a>
        </nav>
        <Search />
        <EngineBadge />
        <div className="seg" role="group" aria-label={tr("Language", "Bahasa")}>
          {(["en", "id"] as const).map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={getLocale() === l} onClick={() => setLocale(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
        <button className="icon-btn" onClick={toggle} aria-label={theme === "dark" ? tr("Use light theme", "Pakai tema terang") : tr("Use dark theme", "Pakai tema gelap")} title={theme === "dark" ? tr("Light theme", "Tema terang") : tr("Dark theme", "Tema gelap")}>
          {theme === "dark"
            ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            : <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>}
        </button>
      </header>
      <Suspense fallback={<main id="main" className="page"><p className="muted">{tr("Loading…", "Memuat…")}</p></main>}>{body}</Suspense>
      <Footer key={route.join("/")} />
    </>
  );
}
