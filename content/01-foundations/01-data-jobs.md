---
title: Data jobs and the life of data
level: beginner
minutes: 20
summary: What data analysts, data engineers, analytics engineers and information systems people do, how data travels from an app to a decision, and your first query on the sample data.
---

## Why organisations pay for data work

Every business already has data: every sale at the till, every tap in the app, every invoice. On its own that data answers nothing. Someone has to collect it, keep it correct, and turn it into answers such as "which store should open longer on Fridays?" or "did the new loyalty card bring customers back?". That chain of work is what the jobs in this course are about.

In this course you work for **Kopi Kita**, a small chain of coffee shops in six Indonesian cities. Its till, app and website produce the tables you will query in every lesson.

## The life of data

Data moves through the same stages in almost every organisation:

1. **Sources**: the systems that run the business (the till, the ordering app, the accounting software) write rows as things happen.
2. **Ingest**: copies of those rows are taken out of the source systems, so analysis never slows the till down.
3. **Store**: the copies land in a **data warehouse** or **data lake**, a database built for reading large amounts of data.
4. **Transform**: raw tables are cleaned, joined and reshaped into tables with clear meanings, such as "one row per completed order".
5. **Analyse**: people ask questions with SQL, spreadsheets, Python and charts.
6. **Decide**: someone changes a price, a schedule or a plan because of the answer.

<!-- viz: data-lifecycle -->

## The roles

The job titles overlap, and small companies give all of them to one person. The centre of each is clear, though:

| Role | Spends the day on | Main tools |
| --- | --- | --- |
| Data analyst | answering business questions, reports, dashboards, explaining results | SQL, spreadsheets, Python or R, a BI tool |
| Analytics engineer | turning raw tables into clean, tested, documented models | SQL, dbt, Git |
| Data engineer | pipelines that move data, the warehouse, reliability and cost | SQL, Python, orchestration, cloud |
| Data scientist | predictions, forecasts, experiments | Python, statistics, machine learning |
| Information systems analyst | designing the systems and processes that create data | requirements, process models, databases |

Two things are common to all of them. The first is **SQL**, the language for asking questions of tables; it is the first thing this course teaches. The second is understanding the **business**: a correct query that answers the wrong question is still wrong.

## Your first query

SQL reads almost like an English sentence. The query below asks for every column (`*`) of the first five rows of the `orders` table. Press **Run**: it runs in DuckDB, a database that works inside your browser, on a fresh copy of Kopi Kita's data.

~~~sql run
SELECT *
FROM orders
LIMIT 5;
~~~

Each row is one order: who placed it (`customer_id`), in which store, when, whether it was completed, and how it was paid. You can change the query and run it again; nothing you do can break the data, because every run starts from a clean copy.

Try `FROM stores` instead of `FROM orders`, or remove the `LIMIT` line to see all 600 orders.

<!-- exercise: first-query | All six stores -->
Write a query that shows **every column of every row** of the `stores` table. Press **Check** to compare your result with the expected one.

~~~sql starter
-- Show the stores table
~~~

~~~sql solution
SELECT *
FROM stores;
~~~

<!-- hint: The example above does the same for `orders`. Change the table name and leave out `LIMIT`. -->
<!-- /exercise -->

<!-- quiz -->
1. Why are copies of the data ingested into a warehouse instead of querying the till's own database?
   - [x] So analysis does not slow down or endanger the systems that run the business, and data from many systems can sit together
   - [ ] Because the till's database cannot store dates
   - [ ] Because SQL only works on warehouses
   > Source systems are built for recording transactions quickly. Heavy analytical queries belong on a copy built for reading.
2. Which role is most responsible for making sure yesterday's sales arrive in the warehouse on time?
   - [ ] Data analyst
   - [x] Data engineer
   - [ ] Information systems analyst
   > Moving data reliably from sources into storage is the core of data engineering.
3. What do all the data roles have in common?
   - [ ] They all train machine learning models
   - [x] SQL, and understanding the business question behind the data
   - [ ] They all design the till software
   > SQL is the shared language; the business question decides whether an answer is useful.
4. What does `LIMIT 5` do in `SELECT * FROM orders LIMIT 5`?
   - [ ] It keeps the five newest orders
   - [x] It returns at most five rows
   - [ ] It returns five columns
   > LIMIT cuts the result after that many rows. Without ORDER BY, which five you get is not guaranteed.
<!-- /quiz -->
