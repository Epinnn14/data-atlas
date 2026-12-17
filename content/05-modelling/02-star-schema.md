---
title: Dimensional modelling and the star schema
level: intermediate
minutes: 40
summary: Facts and dimensions, choosing the grain of a fact table, the star schema that most warehouses and BI tools are built on, a date dimension and why it matters, and surrogate keys.
---

## Models for reading

Application tables are normalised so that writing is safe. Analysts mostly read, and the questions are always the same shape: some **numbers** (revenue, quantity), cut by some **descriptions** (date, store, product, customer). **Dimensional modelling**, the approach Ralph Kimball made popular, organises a warehouse around exactly that shape.

- A **fact table** records business events at a chosen grain, with the numbers (measures) about them and keys to the dimensions. `fact_sales`: one row per order line.
- **Dimension tables** hold the descriptive attributes you group and filter by, often denormalised for convenience: `dim_store` has the area, city and opening date together.

<!-- viz: star-schema -->

Drawn out, the fact table sits in the middle with dimensions around it: a **star schema**. Every report is the fact table joined to a few dimensions, which BI tools understand directly.

## Choose the grain first

The **grain** says what one row of the fact table is. It is the most important design decision, and it is made before choosing any columns: "one row per product per completed order". Every measure must be true at that grain. Mixing grains (an order-level delivery fee on every order line) brings back the fan-out problem from the joins lesson. When two processes have different grains, they get two fact tables: `fact_sales` per line, `fact_app_events` per tap.

The finer the grain, the more questions the table can answer; a daily summary cannot tell you which hour was busiest. Store the finest grain you can afford and summarise in views.

## The date dimension

A `dim_date` table has one row per calendar day, with columns for everything people group by: month, quarter, weekday, holidays, pay weeks, the fiscal year. It looks redundant, since dates can be computed, but it does two things functions cannot:

- It holds **business knowledge**: which days are public holidays in Indonesia, which week the promotions ran.
- It contains **every** day, including days without sales. Averages per day computed from the fact table alone silently skip the zero days.

~~~sql run
CREATE TABLE dim_date AS
SELECT CAST(strftime(d, '%Y%m%d') AS INTEGER) AS date_key,
       d::DATE            AS date,
       month(d)           AS month_number,
       dayname(d)         AS weekday,
       isodow(d)          AS weekday_number,
       isodow(d) >= 6     AS is_weekend
FROM range(DATE '2025-01-01', DATE '2026-01-01', INTERVAL 1 DAY) AS t(d);

SELECT COUNT(*) AS days, COUNT(*) FILTER (WHERE is_weekend) AS weekend_days
FROM dim_date;
~~~

Kopi Kita sold something on 278 of the 365 days. An average over the days with sales says what a selling day looks like; an average over all calendar days says what to expect on a day. Only the date dimension gives the second.

## Surrogate keys

Dimensions in a warehouse usually get their own key (`store_key`), a meaningless integer, instead of reusing the application's id. The application might reuse or change its ids, two source systems might both have a customer 17, and the next lesson's slowly changing dimensions need several rows for one store. The date dimension is the exception: `20250314` is a convenient, readable key.

## Building it in SQL

In practice the star is built by SQL that runs after each load, with each table a `CREATE TABLE ... AS SELECT` or a view:

~~~sql run
CREATE TABLE fact_sales AS
SELECT CAST(strftime(o.ordered_at, '%Y%m%d') AS INTEGER) AS date_key,
       o.store_id,
       i.product_id,
       o.customer_id,
       i.quantity,
       i.quantity * i.unit_price AS revenue
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed';

SELECT p.category, SUM(f.revenue) AS revenue
FROM fact_sales AS f
JOIN products AS p ON p.product_id = f.product_id
GROUP BY p.category
ORDER BY revenue DESC;
~~~

Note what the model decided: only completed orders enter `fact_sales`, so nobody downstream can forget the filter.

<!-- exercise: weekday-average | Average revenue per weekday, honestly -->
Build `dim_date` for 2025 (as in the lesson, with at least `date_key`, `weekday` and `weekday_number`) and `fact_sales` (as in the lesson). Then return, per weekday, `weekday_number`, `weekday`, `calendar_days` (how many such days 2025 had) and `avg_revenue`: the average revenue per **calendar** day, counting days without sales as 0, rounded to a whole number. Sort by `weekday_number`.

~~~sql starter
CREATE TABLE fact_sales AS
SELECT CAST(strftime(o.ordered_at, '%Y%m%d') AS INTEGER) AS date_key,
       i.quantity * i.unit_price AS revenue
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed';

SELECT date_key, SUM(revenue) AS revenue
FROM fact_sales
GROUP BY date_key
ORDER BY date_key
LIMIT 5;
~~~

~~~sql solution
CREATE TABLE dim_date AS
SELECT CAST(strftime(d, '%Y%m%d') AS INTEGER) AS date_key,
       d::DATE    AS date,
       dayname(d) AS weekday,
       isodow(d)  AS weekday_number
FROM range(DATE '2025-01-01', DATE '2026-01-01', INTERVAL 1 DAY) AS t(d);

CREATE TABLE fact_sales AS
SELECT CAST(strftime(o.ordered_at, '%Y%m%d') AS INTEGER) AS date_key,
       i.quantity * i.unit_price AS revenue
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed';

WITH daily AS (
  SELECT d.date,
         d.weekday_number,
         d.weekday,
         COALESCE(SUM(f.revenue), 0) AS revenue
  FROM dim_date AS d
  LEFT JOIN fact_sales AS f ON f.date_key = d.date_key
  GROUP BY d.date, d.weekday_number, d.weekday
)
SELECT weekday_number,
       weekday,
       COUNT(*)            AS calendar_days,
       ROUND(AVG(revenue)) AS avg_revenue
FROM daily
GROUP BY weekday_number, weekday
ORDER BY weekday_number;
~~~

<!-- hint: Start from `dim_date` and `LEFT JOIN fact_sales`, so days without sales stay, and turn their NULL revenue into 0 with `COALESCE`. -->
<!-- hint: First one row per day (a CTE), then average those days per weekday. -->
<!-- /exercise -->

<!-- quiz -->
1. What is the grain of a fact table?
   - [x] What one row represents, such as one product in one completed order
   - [ ] The number of columns
   - [ ] How often it is loaded
   > Decide the grain first; every measure and dimension must fit it.
2. Where does a store's city belong in a star schema?
   - [ ] In the fact table, on every row
   - [x] In the store dimension
   - [ ] In the date dimension
   > Descriptions live in dimensions; facts hold keys and numbers.
3. Why compute daily averages from a date dimension rather than from the fact table alone?
   - [x] The date dimension has every day, so days without sales count as zero instead of disappearing
   - [ ] The fact table has no dates
   - [ ] It is faster
   > Averaging only over days with sales answers a different, rosier question.
4. An order has a delivery fee per order, and the fact table is per order line. What is the problem with putting the fee on each line?
   - [ ] None
   - [x] It mixes grains: summing the fee over lines counts it once per line
   - [ ] Fees cannot be stored in warehouses
   > Different grains belong in different fact tables, or the fee must be split across the lines.
<!-- /quiz -->
