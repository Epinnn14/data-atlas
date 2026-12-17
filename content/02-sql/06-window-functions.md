---
title: Window functions
level: intermediate
minutes: 40
summary: Computing over neighbouring rows without collapsing them: OVER and PARTITION BY, ranking with ROW_NUMBER, RANK and DENSE_RANK, running totals and moving averages with frames, LAG and LEAD for change over time, and QUALIFY.
---

## Aggregates that keep every row

`GROUP BY` answers "how much per city?" by turning each city's rows into one. Often you want the opposite: keep every row, and put next to it a number computed from related rows. "What share of its city's revenue is this store?", "was this month better than the last?", "which is each customer's first order?". These are **window functions**.

A window function is an ordinary function followed by `OVER (...)`, which describes the window of rows it looks at:

~~~sql run
SELECT area,
       city,
       size_m2,
       SUM(size_m2) OVER ()                    AS total_m2,
       SUM(size_m2) OVER (PARTITION BY city)   AS city_m2,
       ROUND(100.0 * size_m2 / SUM(size_m2) OVER (PARTITION BY city), 1) AS pct_of_city
FROM stores
ORDER BY city, area;
~~~

- `OVER ()` is a window over the whole result.
- `OVER (PARTITION BY city)` makes one window per city, like the groups of `GROUP BY`, but the rows stay.

Window functions run after `WHERE`, `GROUP BY` and `HAVING`, at the same time as `SELECT`. So they can work on the result of a grouping, which is how most real ones are used.

## Ranking

Three functions number the rows of each partition in the order given by `ORDER BY` inside `OVER`:

| Function | Ties | Example for 300, 250, 250, 200 |
| --- | --- | --- |
| `ROW_NUMBER()` | always different numbers | 1, 2, 3, 4 |
| `RANK()` | same rank, then a gap | 1, 2, 2, 4 |
| `DENSE_RANK()` | same rank, no gap | 1, 2, 2, 3 |

~~~sql run
WITH product_revenue AS (
  SELECT p.category,
         p.name,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM order_items AS i
  JOIN products AS p ON p.product_id = i.product_id
  JOIN orders   AS o ON o.order_id = i.order_id
  WHERE o.status = 'completed'
  GROUP BY p.category, p.name
)
SELECT category,
       name,
       revenue,
       ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, name) AS rank_in_category
FROM product_revenue
ORDER BY category, rank_in_category;
~~~

To keep only the top row per group you cannot use `WHERE rank_in_category = 1`, because `WHERE` runs before the window is computed. Wrap the query in a CTE and filter outside, or use DuckDB's `QUALIFY`, which filters on window results directly:

```sql
SELECT ...
FROM product_revenue
QUALIFY ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, name) = 1;
```

"Top N per group" is among the most common questions in analytics, and this is its standard answer.

## Frames: running totals and moving averages

With `ORDER BY` inside `OVER`, an aggregate is computed over a **frame**: the rows from some point up to the current one. By default the frame runs from the first row to the current row, which gives a running total.

<!-- viz: window-frame -->

~~~sql run
WITH daily AS (
  SELECT ordered_at::DATE AS day,
         COUNT(*)         AS orders
  FROM orders
  WHERE ordered_at >= '2025-11-01' AND ordered_at < '2025-11-15'
  GROUP BY 1
)
SELECT day,
       orders,
       SUM(orders) OVER (ORDER BY day)  AS running_total,
       ROUND(AVG(orders) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 2) AS avg_7_rows
FROM daily
ORDER BY day;
~~~

`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` is a frame of seven rows. Note that it counts **rows**: a day without orders has no row here, so seven rows can cover more than seven days. For a true seven-day window, first make sure every day has a row, or use `RANGE BETWEEN INTERVAL 6 DAY PRECEDING AND CURRENT ROW`.

## LAG and LEAD: the row before and after

`LAG(x)` returns `x` from the previous row in the window's order, `LEAD(x)` from the next one. That turns "compare with last month" into one line:

~~~sql run
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_at)::DATE AS month,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY 1
)
SELECT month,
       revenue,
       LAG(revenue) OVER (ORDER BY month) AS previous,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month)) / LAG(revenue) OVER (ORDER BY month), 1) AS growth_pct
FROM monthly
ORDER BY month;
~~~

The first month has no previous row, so `LAG` gives NULL, and so does every calculation that uses it.

<!-- exercise: top-per-category | Best product in each category -->
For each product category, return the product with the highest revenue from completed orders: `category`, `name` and `revenue`, sorted by `category`. Break ties by name.

~~~sql starter
WITH product_revenue AS (
  SELECT p.category,
         p.name,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM order_items AS i
  JOIN products AS p ON p.product_id = i.product_id
  JOIN orders   AS o ON o.order_id = i.order_id
  WHERE o.status = 'completed'
  GROUP BY p.category, p.name
)
SELECT category, name, revenue
FROM product_revenue
ORDER BY category;
~~~

~~~sql solution
WITH product_revenue AS (
  SELECT p.category,
         p.name,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM order_items AS i
  JOIN products AS p ON p.product_id = i.product_id
  JOIN orders   AS o ON o.order_id = i.order_id
  WHERE o.status = 'completed'
  GROUP BY p.category, p.name
)
SELECT category, name, revenue
FROM product_revenue
QUALIFY ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, name) = 1
ORDER BY category;
~~~

<!-- hint: Number the products within each category with `ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, name)`. -->
<!-- hint: Keep the first one with `QUALIFY ... = 1`, placed after `FROM` and before `ORDER BY`. -->
<!-- /exercise -->

<!-- exercise: month-change | Change from the month before -->
Return `month`, `revenue` and `change`, the revenue minus the previous month's revenue, for every month, in order. Use completed orders only.

~~~sql starter
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_at)::DATE AS month,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY 1
)
SELECT month, revenue
FROM monthly
ORDER BY month;
~~~

~~~sql solution
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_at)::DATE AS month,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY 1
)
SELECT month,
       revenue,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change
FROM monthly
ORDER BY month;
~~~

<!-- hint: `LAG(revenue) OVER (ORDER BY month)` is last month's revenue. -->
<!-- /exercise -->

<!-- exercise: first-orders | Where new customers start -->
A customer's **first order** is their order with the earliest `ordered_at` (use `order_id` to break ties). Count, per store city, how many customers placed their first order there. Return `city` and `new_customers`, the most first, then by city.

~~~sql starter
SELECT o.customer_id, o.store_id, o.ordered_at
FROM orders AS o
ORDER BY o.customer_id, o.ordered_at;
~~~

~~~sql solution
WITH first_orders AS (
  SELECT o.store_id
  FROM orders AS o
  QUALIFY ROW_NUMBER() OVER (PARTITION BY o.customer_id ORDER BY o.ordered_at, o.order_id) = 1
)
SELECT s.city,
       COUNT(*) AS new_customers
FROM first_orders AS f
JOIN stores AS s ON s.store_id = f.store_id
GROUP BY s.city
ORDER BY new_customers DESC, s.city;
~~~

<!-- hint: In a CTE, keep each customer's first order: `QUALIFY ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at, order_id) = 1`. -->
<!-- hint: Then join `stores` and count per city. -->
<!-- /exercise -->

<!-- quiz -->
1. What is the main difference between `SUM(x) OVER (PARTITION BY city)` and `SUM(x) ... GROUP BY city`?
   - [x] The window version keeps every row and adds the city total to each; GROUP BY returns one row per city
   - [ ] They return the same rows
   - [ ] The window version cannot be combined with other columns
   > Windows compute across rows without collapsing them.
2. Revenues 300, 250, 250, 200. What does RANK() give?
   - [ ] 1, 2, 3, 4
   - [x] 1, 2, 2, 4
   - [ ] 1, 2, 2, 3
   > RANK gives ties the same rank and leaves a gap after them; DENSE_RANK leaves no gap.
3. Why does `WHERE ROW_NUMBER() OVER (...) = 1` fail?
   - [ ] ROW_NUMBER needs PARTITION BY
   - [x] WHERE is evaluated before window functions exist; use QUALIFY or filter in an outer query
   - [ ] = 1 must be written as IS 1
   > Window functions are computed with SELECT, after WHERE.
4. What does `LAG(revenue) OVER (ORDER BY month)` return for the first month?
   - [ ] 0
   - [x] NULL
   - [ ] The first month's revenue
   > There is no previous row, so the value is unknown.
5. A moving average uses `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` on daily rows, but some days had no orders and no row. What is wrong?
   - [x] Seven rows can span more than seven days, so it is not a 7-day average
   - [ ] Nothing, ROWS always means days
   - [ ] The frame must include FOLLOWING rows
   > ROWS counts rows. Fill the missing days first, or use a RANGE frame on the date.
<!-- /quiz -->
