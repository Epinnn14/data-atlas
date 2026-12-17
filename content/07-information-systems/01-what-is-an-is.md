---
title: What an information system is
level: beginner
minutes: 30
summary: The five components of an information system, the difference between data and information, the types of systems from transaction processing to executive dashboards, and how information systems create value for an organisation.
---

## More than software

An **information system** (IS) is the combination that turns data into information an organisation acts on. Software is only one part of it. The usual list has five components:

1. **People**: baristas, managers, analysts, customers using the app.
2. **Processes**: the agreed steps, such as how an order is taken, paid and prepared.
3. **Data**: the recorded facts, in tables like the ones you have queried.
4. **Software**: the till application, the ordering app, the warehouse, the dashboard.
5. **Hardware and networks**: tills, phones, servers, the cloud.

A system fails when any one of them is missing. A perfect app with a process nobody follows produces wrong data; good data that never reaches the manager who decides is worthless. Information systems as a field studies all five together, which is what sets it apart from computer science (mostly software) and from data science (mostly data).

## Data, information, knowledge

**Data** are recorded facts: order 1042, 2 Cold Brew, 70 000 rupiah, 08:14. **Information** is data organised to answer a question: Tunjungan sold 811 000 rupiah in December, the most of any store. **Knowledge** is understanding built from information: December sales fall when the Medan till goes offline, so someone should check it each week. Each step needs context and purpose that the raw data does not contain.

## Types of systems

Organisations have systems at every level, each serving different people:

<!-- viz: is-pyramid -->

- **Transaction processing systems (TPS)** record the daily operations: every sale, payment and delivery. They must be fast, reliable and correct, and they are the source of almost all the data in this course.
- **Management information systems (MIS)** summarise transactions into regular reports for managers: sales per store per month against target.
- **Decision support systems (DSS)** help with less routine decisions through models and what-if analysis: the effect of a price change, the best location for a new store.
- **Executive information systems (EIS)** give the top of the organisation a few key numbers and trends, often with outside data.

Modern tools blur the lines (one BI tool serves several levels), but the distinction is still useful for asking: who is this for, and what decision does it support?

## How information systems create value

Information systems are justified by what they let the organisation do better: lower costs (no double entry at the till), better decisions (stock ordered from forecasts instead of guesses), new products (ordering by app), closer customer relationships (a loyalty programme). They are also a **socio-technical** change: a new system changes jobs and habits, so many IS projects fail not on technology but on adoption, which is why IS analysts spend as much time with people and processes as with software.

## An MIS report

The query below is a typical MIS report: transaction data from the TPS, compared with a target set by management.

~~~sql run
CREATE TABLE targets (store_id INTEGER PRIMARY KEY, december_target INTEGER NOT NULL);
INSERT INTO targets VALUES (1, 800000), (2, 800000), (3, 700000), (4, 700000), (5, 400000), (6, 400000);

SELECT s.area, t.december_target, COUNT(o.order_id) AS december_orders
FROM targets AS t
JOIN stores AS s ON s.store_id = t.store_id
LEFT JOIN orders AS o ON o.store_id = t.store_id
                     AND o.status = 'completed'
                     AND o.ordered_at >= '2025-12-01'
GROUP BY s.area, t.december_target
ORDER BY december_orders DESC, s.area;
~~~

<!-- exercise: target-report | Target attainment for December -->
With the same `targets` table, return for every store: `area`, `target` (the December target), `revenue` (December revenue from completed orders, 0 when there was none) and `attainment_pct`, revenue as a percentage of target, rounded to one decimal. Sort by `attainment_pct`, highest first.

~~~sql starter
CREATE TABLE targets (store_id INTEGER PRIMARY KEY, december_target INTEGER NOT NULL);
INSERT INTO targets VALUES (1, 800000), (2, 800000), (3, 700000), (4, 700000), (5, 400000), (6, 400000);

SELECT s.area, t.december_target AS target
FROM targets AS t
JOIN stores AS s ON s.store_id = t.store_id;
~~~

~~~sql solution
CREATE TABLE targets (store_id INTEGER PRIMARY KEY, december_target INTEGER NOT NULL);
INSERT INTO targets VALUES (1, 800000), (2, 800000), (3, 700000), (4, 700000), (5, 400000), (6, 400000);

WITH december AS (
  SELECT o.store_id, SUM(i.quantity * i.unit_price) AS revenue
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed' AND o.ordered_at >= '2025-12-01'
  GROUP BY o.store_id
)
SELECT s.area,
       t.december_target AS target,
       COALESCE(d.revenue, 0) AS revenue,
       ROUND(100.0 * COALESCE(d.revenue, 0) / t.december_target, 1) AS attainment_pct
FROM targets AS t
JOIN stores AS s ON s.store_id = t.store_id
LEFT JOIN december AS d ON d.store_id = t.store_id
ORDER BY attainment_pct DESC;
~~~

<!-- hint: Compute December revenue per store in a CTE, then `LEFT JOIN` it to the targets so the store without sales stays. -->
<!-- hint: `COALESCE(d.revenue, 0)` turns the missing revenue into 0. -->
<!-- /exercise -->

<!-- quiz -->
1. A new till app works perfectly, but staff keep writing orders on paper during busy hours. Which component of the information system is failing?
   - [ ] Software
   - [x] Process (and the people following it)
   - [ ] Hardware
   > An information system is people, processes, data, software and hardware together.
2. Which is information rather than data?
   - [ ] Order 1042 contained 2 Cold Brew
   - [x] Tunjungan had the highest December revenue of all stores
   - [ ] The till's timestamp 08:14:31
   > Information is data organised to answer a question.
3. A monthly report of sales per store against target belongs to which type of system?
   - [ ] Transaction processing
   - [x] Management information system
   - [ ] Executive information system
   > MIS summarises transactions into regular reports for managers.
4. Why do many information system projects fail?
   - [ ] The technology is always too new
   - [x] People do not adopt the new system or process, even when the software works
   - [ ] Databases cannot handle business data
   > Information systems are socio-technical: change management matters as much as code.
<!-- /quiz -->
