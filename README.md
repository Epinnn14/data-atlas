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

| Level | Parts | Lessons |
|---|---|---|
| **1. Foundations** | Working with data · SQL | 11, and a mini project |
| **2. Data analyst** | Data analysis with Python · Charts, dashboards and stories | 9, and a mini project |
| **3. Data engineer** | Data modelling · Data engineering | 8, and a mini project |
| **4. Information systems** | Information systems · Governance, privacy and security | 7, and a mini project |

| Part | Lessons |
|---|---|
| **Working with data** | Data jobs and the life of data · Tables, types and tidy data · Meet Kopi Kita, the sample data |
| **SQL** | SELECT, sorting and the order a query runs in · Filtering rows with WHERE · Counting and summing with GROUP BY · Joining tables · Subqueries and CTEs · Window functions · Dates, text and cleaning messy values · Creating tables and changing data |
| **Data analysis with Python** | pandas for people who know SQL · Cleaning data with pandas · Describing data · Samples, uncertainty and confidence intervals · A/B tests and statistical significance · Metrics, cohorts and funnels |
| **Charts, dashboards and stories** | Choosing the right chart · Drawing clear charts with matplotlib · Dashboards, BI tools and telling the story |
| **Data modelling** | Designing tables for applications · Dimensional modelling and the star schema · Slowly changing dimensions |
| **Data engineering** | File formats: CSV, JSON and Parquet · ETL, ELT and loads you can run twice · Orchestration: scheduling pipelines · Warehouses, lakes and streaming · Data quality, tests and analytics engineering |
| **Information systems** | What an information system is · Enterprise systems: ERP, CRM and SCM · Business processes and process mining · Systems analysis and design |
| **Governance, privacy and security** | Data governance, metadata and lineage · Personal data and privacy law · IT governance and information security |

Each level ends with a mini project on the same data:

1. *Kopi Kita's year in review*: the headline numbers of 2025, how many customers come back, where
   the app funnel loses people, and how the stores rank.
2. *Why did December drop?* Revenue fell 40% from November to December. Find out where, and whether
   the average order changed, then write the answer the owners need.
3. *Kopi Kita's first warehouse*: build a small star schema from the source tables, protect it with
   data tests, and set up the freshness alert that would have caught Medan's missing data.
4. *A privacy-safe data export*: a partner bank wants customer data. Decide what can leave, build an
   aggregated export that hides small groups, and give the internal analyst a pseudonymised table.

## Three sites, one path

Data Atlas has two sister sites on the same address, and your progress in each shows up on the
others' home pages:

- [codepedia](https://epinnn14.github.io/codepedia/) teaches programming languages from scratch,
  including the Python that the Level 2 lessons here use. SQL needs no programming, so Level 1
  works without it.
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
