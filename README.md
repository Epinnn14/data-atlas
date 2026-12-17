# Data Atlas

[![ci](https://github.com/Epinnn14/data-atlas/actions/workflows/ci.yaml/badge.svg)](https://github.com/Epinnn14/data-atlas/actions/workflows/ci.yaml)
[![pages](https://github.com/Epinnn14/data-atlas/actions/workflows/pages.yaml/badge.svg)](https://epinnn14.github.io/data-atlas/)

**Learn to work with data, on real data, in your browser.** A free course for the jobs around data:
data analyst, data engineer, analytics engineer and information systems. Every lesson uses the same
sample business, **Kopi Kita**, a small chain of coffee shops in six Indonesian cities, with its
stores, customers, menu, a year of orders and the events from its app. You write SQL and Python
against those tables, and your answers are checked right on the page. Nothing is sent to a server,
so it also works offline.

**In English and Indonesian.** Every lesson, exercise, quiz and the whole interface come in both
languages; switch with the EN / ID button at the top.

**Open it:** [epinnn14.github.io/data-atlas](https://epinnn14.github.io/data-atlas/)

![The curriculum](docs/home.png)

## What a lesson looks like

1. **The idea** in plain words, with tables that show what is happening.
2. **Examples you can run.** Every query in the text has a Run button. Change it and run it again:
   each run starts from a fresh copy of the data, so nothing can break.
3. **A visual you can play with.** Step through the order a query runs in, switch between join
   types and watch which rows survive, move a window frame along a table, see how tidy data differs
   from a spreadsheet.
4. **Exercises.** Write the query yourself and press **Check**. Your result is compared with the
   expected one, and you see what matches: the columns, the number of rows, the values. Hints come
   one at a time; the solution is there when you are stuck.
5. **Check your understanding.** Multiple-choice questions that explain why each answer is right
   or wrong. Questions you miss come back for review a few days later.

![A lesson with a runnable query](docs/lesson.png)

There is also a **Playground** for free SQL or Python on the sample data, with every table and
column listed next to the editor. When a query stops with a common error (a column that does not
exist, a missing GROUP BY, a comparison with NULL), a short note under the message says what it
usually means.

## Curriculum

The course is organised in four levels. All of them are open from the start; each ends with an
optional exam (ten quiz questions and two exercises) that marks the level as finished, and each has
a mini project that puts its lessons together.

| Level | Parts | Status |
|---|---|---|
| **1. Foundations** | Working with data · SQL | ready: 11 lessons and a mini project |
| **2. Data analyst** | Data analysis with Python · Charts, dashboards and stories | next |
| **3. Data engineer** | Data modelling · Data engineering | planned |
| **4. Information systems** | Information systems · Governance, privacy and security | planned |

| Part | Lessons |
|---|---|
| **Working with data** | Data jobs and the life of data · Tables, types and tidy data · Meet Kopi Kita, the sample data |
| **SQL** | SELECT, sorting and the order a query runs in · Filtering rows with WHERE · Counting and summing with GROUP BY · Joining tables · Subqueries and CTEs · Window functions · Dates, text and cleaning messy values · Creating tables and changing data |

The first mini project, *Kopi Kita's year in review*, asks for the headline numbers of 2025, how
many customers come back, where the app funnel loses people, and how the stores rank.

## Three sites, one path

Data Atlas has two sister sites on the same address, and your progress in each shows up on the
others' home pages:

- [codepedia](https://epinnn14.github.io/codepedia/) teaches programming languages from scratch,
  including the Python that the analysis lessons here use. SQL needs no programming, so you can
  start here first.
- [ml-atlas](https://epinnn14.github.io/ml-atlas/) teaches machine learning, the step after the data
  is clean and understood.

One progress file holds all three sites: save it at the bottom of any page and load it on another
computer.

## Your progress

Progress, your code and your quiz answers are saved in your browser only. There are no accounts.
Use **save to a file** at the bottom of the page to keep a copy or move to another computer.

## For contributors

How the site works, how lessons are written and how they are checked is in
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT, for both the code and the lessons.
