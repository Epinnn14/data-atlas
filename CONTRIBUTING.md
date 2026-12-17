# Contributing to Data Atlas

The site is a static Vite + React + TypeScript app with CodeMirror 6 as the editor. It was started
from ml-atlas and keeps its structure; the additions are SQL with DuckDB, runnable examples and the
sample data.

## Run it

Node.js 20 or newer:

```bash
npm install
npm run offline   # once: keep pandas, numpy, matplotlib and scipy local (uses the Pyodide release, ~400 MB, kept in .cache/)
npm run dev       # http://localhost:5173
```

## How it works

- **SQL** runs in [DuckDB-wasm](https://duckdb.org/docs/api/wasm/overview) (the `eh` build, about
  8 MB compressed, loaded on first use). [`src/sql/core.ts`](src/sql/core.ts) loads the sample data
  once into DuckDB's default database and gives every run a fresh copy in a database called `kopi`,
  so learners can `UPDATE`, `DELETE` and `CREATE` freely. Query results are cast to text by DuckDB
  itself (`SELECT COLUMNS(*)::VARCHAR FROM (...)`), with the column types from `DESCRIBE`, so what
  the page shows is what the DuckDB command line shows. [`src/sql/runner.ts`](src/sql/runner.ts) is
  the page's handle: one run at a time, a 20 second limit, and a fresh database after a stop.
- **SQL exercises** are checked by comparing the last table the learner's code returns with the last
  table of the solution: the same column names (any letter case), the same number of rows, and the
  same values. Rows must be in the same order only when the solution's own top-level `ORDER BY`
  fixes one. Numbers compare with a small tolerance.
- **Python** runs in [Pyodide](https://pyodide.org) in a Web Worker, as in ml-atlas. The sample CSV
  files are written to `/data`, which is the working folder, so `pd.read_csv("orders.csv")` works.
  Python exercises use the `test_*` harness in [`src/py/harness.py`](src/py/harness.py).
- **The sample data** is made by [`scripts/make-data.py`](scripts/make-data.py) with a fixed seed;
  [`data/schema.sql`](data/schema.sql) creates the tables and the CSV files fill them. Changing the
  script changes the answers of many exercises: run `npm run check` afterwards.
- **Progress** is kept in localStorage under `data-atlas:`. The progress file has the same format as
  codepedia's and ml-atlas's (`app: codepedia+ml-atlas`, version 2) and holds the keys of all three
  sites; each site restores only the prefixes it knows.

## Writing a lesson

One Markdown file per lesson in `content/NN-track/NN-slug.md`; the tracks are listed in
[`content/tracks.json`](content/tracks.json), and a track appears on the site once it has a lesson.
The levels are in [`src/lib/levels.ts`](src/lib/levels.ts).

```markdown
---
title: Joining tables
level: beginner            # beginner | intermediate | advanced | senior
minutes: 35
summary: One sentence shown in the curriculum.
---

## A heading

Text. A runnable example (add ` fails` after `run` when it shows an error on purpose):

~~~sql run
SELECT * FROM stores;
~~~

<!-- viz: join-types -->

<!-- exercise: store-revenue | Revenue per store -->
What to write. Say exactly which columns, which order, and how ties are broken.
~~~sql starter
SELECT ...
~~~
~~~sql solution
SELECT ...
~~~
<!-- hint: One hint per comment, revealed one at a time. -->
<!-- /exercise -->

<!-- quiz -->
1. Question?
   - [ ] wrong option
   - [x] right option
   > Why it is right.
<!-- /quiz -->
```

Python exercises use `~~~python starter`, `~~~python solution` and `~~~python tests` blocks, as in
ml-atlas. Visual names are the keys of the table in [`src/viz/index.ts`](src/viz/index.ts); their
words are translated in [`src/viz/id.ts`](src/viz/id.ts).

**The Indonesian version** sits next to the lesson as `NN-slug.id.md`: only `title` and `summary` in
the front matter, the translated text, quiz and hints. Runnable examples are copied as they are.
Exercises keep their header and leave out the code, which comes from the English lesson; a Python
exercise adds a `~~~checks` block with one translated test sentence per test. The build fails when
the two versions stop lining up.

Mini projects live in `projects/N-slug.md`, one per level at most, in the same format.

## Checks

```bash
npm run build   # lint every lesson (front matter, links, ids, translations), type-check, build
npm run check   # every SQL solution passes its own checks and every starter fails; every example runs;
                # ORDER BYs without tie-breakers are caught; Python exercises run in Pyodide
npm run e2e     # Playwright on the built site: every lesson in both languages on a phone and a desktop,
                # SQL and Python in the browser, a project step, keyboard use, the progress file
```

CI runs all three on every push and deploys the site to GitHub Pages.
