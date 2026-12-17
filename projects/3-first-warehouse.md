---
title: Mini project: Kopi Kita's first warehouse
level: advanced
minutes: 50
summary: Level 3 put together. Build a small star schema from the source tables, answer a question from it, protect it with data tests, and set up the freshness alert that would have caught Medan's missing data a month early.
---

## The brief

Until now every analysis started from the application tables. Kopi Kita wants a proper analytical model: a fact table everybody uses, dimensions with clean descriptions, tests that run after each load, and an alert when a store's data stops arriving. Each step is one SQL script; because every run starts from fresh data, each script builds the tables it needs.

<!-- exercise: build-star | Step 1: build the star and use it -->
Create `dim_customer` with `customer_id`, `city` and `channel`, where a missing channel becomes `'unknown'`. Create `fact_sales` at the grain of one product in one **completed** order, with `order_id`, `product_id`, `customer_id`, `store_id`, `sale_date` (a DATE), `quantity` and `revenue`. Then answer from the star: revenue and the number of different customers per acquisition `channel`, as `channel`, `revenue` and `customers`, highest revenue first.

~~~sql starter
CREATE TABLE dim_customer AS
SELECT customer_id, city, channel
FROM customers;

SELECT channel, COUNT(*) AS customers
FROM dim_customer
GROUP BY channel;
~~~

~~~sql solution
CREATE TABLE dim_customer AS
SELECT customer_id, city, COALESCE(channel, 'unknown') AS channel
FROM customers;

CREATE TABLE fact_sales AS
SELECT o.order_id, i.product_id, o.customer_id, o.store_id,
       o.ordered_at::DATE AS sale_date,
       i.quantity,
       i.quantity * i.unit_price AS revenue
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed';

SELECT c.channel,
       SUM(f.revenue) AS revenue,
       COUNT(DISTINCT f.customer_id) AS customers
FROM fact_sales AS f
JOIN dim_customer AS c ON c.customer_id = f.customer_id
GROUP BY c.channel
ORDER BY revenue DESC;
~~~

<!-- hint: `COALESCE(channel, 'unknown')` in the dimension means no report can forget the unknown channel. -->
<!-- hint: Build `fact_sales` as in the star schema lesson, then join it to `dim_customer`. -->
<!-- /exercise -->

Walk-in customers bring the most revenue, and the eight customers with an unknown channel still spent almost three million: worth asking the stores to record the channel.

<!-- exercise: star-tests | Step 2: test the fact table -->
Build `fact_sales` as in step 1, then write one query returning `test` and `failures` for these four tests, in this order:

1. `'unique_line'`: pairs of `(order_id, product_id)` that occur more than once,
2. `'positive_quantity'`: rows with a quantity of 0 or less,
3. `'customer_exists'`: rows whose `customer_id` is not in `customers`,
4. `'revenue_not_null'`: rows with a NULL revenue.

~~~sql starter
CREATE TABLE fact_sales AS
SELECT o.order_id, i.product_id, o.customer_id, o.store_id,
       o.ordered_at::DATE AS sale_date, i.quantity, i.quantity * i.unit_price AS revenue
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed';

SELECT 'unique_line' AS test, COUNT(*) AS failures FROM fact_sales;
~~~

~~~sql solution
CREATE TABLE fact_sales AS
SELECT o.order_id, i.product_id, o.customer_id, o.store_id,
       o.ordered_at::DATE AS sale_date, i.quantity, i.quantity * i.unit_price AS revenue
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed';

SELECT 'unique_line' AS test,
       (SELECT COUNT(*) FROM (SELECT order_id, product_id FROM fact_sales GROUP BY 1, 2 HAVING COUNT(*) > 1)) AS failures
UNION ALL
SELECT 'positive_quantity', (SELECT COUNT(*) FROM fact_sales WHERE quantity <= 0)
UNION ALL
SELECT 'customer_exists', (SELECT COUNT(*) FROM fact_sales AS f WHERE NOT EXISTS (SELECT 1 FROM customers AS c WHERE c.customer_id = f.customer_id))
UNION ALL
SELECT 'revenue_not_null', (SELECT COUNT(*) FROM fact_sales WHERE revenue IS NULL);
~~~

<!-- hint: One scalar subquery per test, stacked with `UNION ALL`, as in the data quality lesson. -->
<!-- /exercise -->

<!-- exercise: freshness-alert | Step 3: the freshness alert -->
The data ends on 2025-12-31. Return the stores whose newest order (any status) is **more than 7 days** older than that, with `city`, `area`, `newest_order` (a DATE) and `days_old`, the oldest first.

~~~sql starter
SELECT s.city, s.area, MAX(o.ordered_at) AS newest_order
FROM stores AS s
JOIN orders AS o ON o.store_id = s.store_id
GROUP BY s.city, s.area;
~~~

~~~sql solution
SELECT s.city,
       s.area,
       MAX(o.ordered_at)::DATE AS newest_order,
       date_diff('day', MAX(o.ordered_at)::DATE, DATE '2025-12-31') AS days_old
FROM stores AS s
JOIN orders AS o ON o.store_id = s.store_id
GROUP BY s.city, s.area
HAVING date_diff('day', MAX(o.ordered_at)::DATE, DATE '2025-12-31') > 7
ORDER BY days_old DESC;
~~~

<!-- hint: `date_diff('day', newest, DATE '2025-12-31')` counts the days; the condition is on an aggregate, so it goes in `HAVING`. -->
<!-- /exercise -->

Medan is 33 days behind; with this alert running daily, someone would have called the store at the start of December instead of discovering the gap in the year-end review. Yogyakarta and Kemang are just over the threshold: a quiet week or a problem? Thresholds are tuned with experience, per store if needed.

<!-- quiz -->
1. Why put `COALESCE(channel, 'unknown')` in the dimension rather than in each report?
   - [x] Every report then groups the unknown channel the same way, and none can forget it
   - [ ] It makes the table smaller
   - [ ] Reports cannot use COALESCE
   > Decisions made in the model apply everywhere downstream.
2. A freshness alert fires for a store. What is the right first step?
   - [ ] Delete the store's data
   - [x] Check with the store or the source system whether data stopped arriving or the store was really quiet
   - [ ] Raise the threshold until it stops firing
   > Alerts start an investigation; the threshold is tuned only once the cause is understood.
<!-- /quiz -->
