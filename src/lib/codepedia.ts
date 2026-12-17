// The sister sites: codepedia for learning Python itself, ml-atlas for machine learning. All three live
// on epinnn14.github.io, so what this learner has done there is in the same localStorage and can be
// shown here.
export const CODEPEDIA = "https://epinnn14.github.io/codepedia/";
export const ML_ATLAS = "https://epinnn14.github.io/ml-atlas/";

const BASICS = ["intro", "variables", "operators", "strings", "input-output", "conditionals", "loops", "functions", "collections", "maps-sets", "oop", "interfaces", "errors", "modules", "files", "functional", "memory", "concurrency", "testing", "idioms"];
const DATA = ["numpy-arrays", "numpy-math", "pandas-dataframes", "pandas-analysis", "matplotlib", "data-project"];

/** codepedia's Python chapter titles in English and Indonesian, for links from lessons here. */
export const CHAPTERS: Record<string, [string, string]> = {
  functions: ["Functions", "Fungsi"], collections: ["Lists, arrays and tuples", "List, array, dan tuple"], "maps-sets": ["Maps, dictionaries and sets", "Map, dictionary, dan set"],
  oop: ["Classes, structs and objects", "Class, struct, dan objek"], strings: ["Strings and text", "String dan teks"], errors: ["Errors and exceptions", "Error dan exception"],
  modules: ["Modules and packages", "Modul dan package"], testing: ["Testing", "Pengujian"], files: ["Files and data formats", "File dan format data"],
  "numpy-arrays": ["NumPy arrays", "Array NumPy"], "numpy-math": ["Calculating with NumPy", "Berhitung dengan NumPy"], "pandas-dataframes": ["pandas: tables of data", "pandas: tabel data"],
  "pandas-analysis": ["Cleaning and summarising data", "Membersihkan dan merangkum data"], matplotlib: ["Charts with matplotlib", "Grafik dengan matplotlib"], "data-project": ["From data to an answer", "Dari data menjadi jawaban"],
};

/** The Python each lesson leans on, as codepedia chapters. Lessons not listed need none, or only what earlier lessons used. */
export const PYTHON_FOR: Record<string, string[]> = {};

export interface CodepediaStatus {
  basicsRead: number;
  basicsTotal: number;
  dataRead: number;
  dataTotal: number;
  /** Python level exams passed: beginner, intermediate, advanced */
  levels: number;
  read: Set<string>;
}

const list = (key: string): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch { return []; }
};

export function codepediaStatus(): CodepediaStatus {
  const read = new Set(list("codepedia:read").filter((x) => x.startsWith("python/")).map((x) => x.slice(7)));
  const passed = new Set(list("codepedia:passed"));
  return {
    basicsRead: BASICS.filter((s) => read.has(s)).length,
    basicsTotal: BASICS.length,
    dataRead: DATA.filter((s) => read.has(s)).length,
    dataTotal: DATA.length,
    levels: ["beginner", "intermediate", "advanced"].filter((l) => passed.has(`python/level/${l}`)).length,
    read,
  };
}

export const chapterUrl = (slug: string) => `${CODEPEDIA}#/python/${slug}`;

/** Levels passed in ml-atlas (its progress keeps them under "levels"). */
export function mlAtlasLevels(): number {
  try {
    const p = JSON.parse(localStorage.getItem("ml-atlas:progress") ?? "{}");
    return p && typeof p.levels === "object" && p.levels ? Object.keys(p.levels).length : 0;
  } catch { return 0; }
}
