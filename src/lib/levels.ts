// The course in four levels, all open from the start. Each level ends with an exam: ten questions
// drawn from its lessons' quizzes and two of its exercises; 100% marks the level as finished.
import { LESSONS, loadLesson } from "../content.ts";
import type { Exercise, Lesson, QuizQuestion } from "./lesson.ts";
import { tr } from "./i18n.ts";

export interface Stage { n: number; title: string; blurb: string; tracks: string[] }
const stage = (n: number, title: [string, string], blurb: [string, string], tracks: string[]): Stage =>
  ({ n, tracks, get title() { return tr(...title); }, get blurb() { return tr(...blurb); } });
const ALL_STAGES: Stage[] = [
  stage(1, ["Foundations", "Fondasi"], ["What data work is, the data itself, and SQL: the language every data job uses.", "Apa itu pekerjaan data, datanya sendiri, dan SQL: bahasa yang dipakai di setiap pekerjaan data."], ["foundations", "sql"]),
  stage(2, ["Data analyst", "Data analyst"], ["Cleaning, exploring and testing data with Python, then charts, dashboards and the story they tell.", "Membersihkan, menjelajahi, dan menguji data dengan Python, lalu grafik, dashboard, dan cerita di baliknya."], ["analysis", "visualization"]),
  stage(3, ["Data engineer", "Data engineer"], ["Modelling data, building pipelines, and the warehouses, streams and quality checks behind every report.", "Memodelkan data, membangun pipeline, serta warehouse, stream, dan pemeriksaan kualitas di balik setiap laporan."], ["modelling", "engineering"]),
  stage(4, ["Information systems", "Sistem informasi"], ["How organisations run on information: systems, processes, analysis and design, and the governance around data.", "Bagaimana organisasi berjalan dengan informasi: sistem, proses, analisis dan desain, serta tata kelola data."], ["information-systems", "governance"]),
];
/** the levels that have lessons so far */
export const STAGES: Stage[] = ALL_STAGES.filter((s) => LESSONS.some((l) => s.tracks.includes(l.track)));
export const QUESTIONS = 10;
export const CODING = 2;

export const stageOf = (l: { track: string }): Stage => STAGES.find((s) => s.tracks.includes(l.track)) ?? STAGES[0];
export const lessonsOfStage = (s: Stage) => LESSONS.filter((l) => s.tracks.includes(l.track));
export const levelKey = (n: number) => `level-${n}`;

export interface PoolQuestion { key: string; lesson: Lesson; q: QuizQuestion }
export interface PoolExercise { key: string; lesson: Lesson; ex: Exercise }
/** Every quiz question and exercise of a level; loads the level's lessons. */
export async function loadPool(s: Stage): Promise<{ questions: PoolQuestion[]; exercises: PoolExercise[] }> {
  const questions: PoolQuestion[] = [];
  const exercises: PoolExercise[] = [];
  for (const l of await Promise.all(lessonsOfStage(s).map((m) => loadLesson(m.id))))
    for (const b of l.blocks) {
      if (b.type === "quiz") b.questions.forEach((q, i) => questions.push({ key: `${b.id}/${i}`, lesson: l, q }));
      if (b.type === "exercise") exercises.push({ key: `${l.id}/${b.id}`, lesson: l, ex: b });
    }
  return { questions, exercises };
}

/** k distinct items, drawn at random. */
export function draw<T>(items: T[], k: number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, k);
}
