// The whole route across the three sites: Python in codepedia, data work here, then machine learning
// in ml-atlas. The other sites' progress is read from the same browser storage.
import { CODEPEDIA, codepediaStatus, ML_ATLAS, mlAtlasLevels } from "../lib/codepedia.ts";
import { tr } from "../lib/i18n.ts";
import { useProgress } from "../lib/progress.ts";
import { STAGES } from "../lib/levels.ts";

export default function PathPanel() {
  const p = useProgress();
  const c = codepediaStatus();
  const levelsHere = Object.keys(p.levels).length;
  const ml = mlAtlasLevels();
  const steps = [
    {
      title: tr("Python basics", "Dasar Python"),
      where: "codepedia",
      href: `${CODEPEDIA}#/python`,
      text: tr("Variables, loops, functions, lists and dictionaries: what the Python lessons here assume. SQL needs none of it, so Level 1 can come first.", "Variabel, perulangan, fungsi, list, dan dictionary: yang diandaikan pelajaran Python di sini. SQL tidak membutuhkannya, jadi Level 1 bisa duluan."),
      status: tr(`${c.basicsRead} of ${c.basicsTotal} chapters read · ${c.levels} of 3 level exams passed`, `${c.basicsRead} dari ${c.basicsTotal} bab dibaca · ${c.levels} dari 3 ujian level lulus`),
      done: c.levels >= 2,
    },
    {
      title: tr("Data: analyst, engineer, information systems", "Data: analyst, engineer, sistem informasi"),
      where: "here",
      href: "#/",
      text: tr("SQL, analysis and charts, pipelines and warehouses, and how organisations run on information.", "SQL, analisis dan grafik, pipeline dan warehouse, serta bagaimana organisasi berjalan dengan informasi."),
      status: tr(`${levelsHere} of ${STAGES.length} level exams passed`, `${levelsHere} dari ${STAGES.length} ujian level lulus`),
      done: STAGES.length > 0 && levelsHere >= STAGES.length,
    },
    {
      title: tr("Machine learning, deep learning and AI", "Machine learning, deep learning, dan AI"),
      where: "ml-atlas",
      href: ML_ATLAS,
      text: tr("When the data is ready: models from linear regression to Transformers, written by you.", "Saat datanya siap: model dari regresi linear sampai Transformer, kamu tulis sendiri."),
      status: tr(`${ml} of 3 level exams passed`, `${ml} dari 3 ujian level lulus`),
      done: ml >= 3,
    },
  ];
  return (
    <section className="path" aria-labelledby="path-h">
      <h2 id="path-h">{tr("Your path", "Jalur belajarmu")}</h2>
      <p className="small muted">
        {tr("Three sister sites on the same address, so your progress in each shows up here. New to programming? Python basics come first for the Python lessons; SQL you can start right now.",
            "Tiga situs bersaudara di alamat yang sama, jadi progresmu di masing-masing tampil di sini. Baru belajar pemrograman? Dasar Python dulu untuk pelajaran Python; SQL bisa kamu mulai sekarang juga.")}
      </p>
      <ol className="path-steps">
        {steps.map((s, i) => (
          <li key={s.title} className={s.done ? "done" : ""}>
            <span className="path-n" aria-hidden="true">{s.done ? "✓" : i + 1}</span>
            <div>
              <p className="path-title">
                {s.where === "here" ? <strong>{s.title}</strong> : <a href={s.href}><strong>{s.title}</strong></a>}
                <span className="path-where">{s.where === "here" ? tr("this site", "situs ini") : s.where}</span>
              </p>
              <p className="small">{s.text}</p>
              <p className="small muted">{s.done ? tr("Done: ", "Selesai: ") : ""}{s.status}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
