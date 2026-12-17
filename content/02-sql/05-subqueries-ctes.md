---
title: Subqueries and CTEs
level: intermediate
minutes: 35
summary: Queries inside queries: a single value in a condition, IN and EXISTS, a derived table in FROM, and WITH clauses (CTEs) that break a hard question into named steps you can check one by one.
---

## A query can use the result of another

Some questions need an answer before they can be asked. "Which products cost more than the average product?" needs the average first. SQL lets you write that first query inside the second one, in brackets: a **subquery**.

~~~sql run
SELECT name, price
FROM products
WHERE price > (SELECT AVG(price) FROM products)
ORDER BY price DESC, name;
~~~

The inner query returns exactly one value (one row, one column), so it can stand wherever a value can. That is called a **scalar subquery**. If it returned several rows, the comparison would fail.

## IN and EXISTS

A subquery that returns one column of many rows works with `IN`:

~~~sql run
-- customers who have paid cash at least once
SELECT customer_id, name
FROM customers
WHERE customer_id IN (SELECT customer_id FROM orders WHERE payment = 'cash')
ORDER BY customer_id
LIMIT 8;
~~~

`EXISTS` asks whether a subquery returns any row at all. The subquery may refer to the outer row (`c.customer_id`), which makes it a **correlated** subquery: conceptually it runs once per customer.

~~~sql run
SELECT COUNT(*) AS cash_customers
FROM customers AS c
WHERE EXISTS (
  SELECT 1
  FROM orders AS o
  WHERE o.customer_id = c.customer_id
    AND o.payment = 'cash'
);
~~~

`NOT IN` has a trap: if the subquery returns a NULL, `x NOT IN (...)` is never true, for the reasons in the lesson on filtering. `NOT EXISTS` has no such problem, so prefer it for "rows with no match" when the column can be NULL.

## A query as a table: derived tables

The result of a query is a table, so it can stand in `FROM`. This is how you aggregate **twice**: first per customer, then over the customers.

~~~sql run
SELECT ROUND(AVG(total)) AS avg_spend_per_customer
FROM (
  SELECT o.customer_id,
         SUM(i.quantity * i.unit_price) AS total
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
) AS per_customer;
~~~

## WITH: name the steps

Nested brackets get hard to read quickly. A **common table expression** (CTE), written with `WITH`, gives each step a name and puts the steps in reading order:

~~~sql run
WITH per_customer AS (
  SELECT o.customer_id,
         SUM(i.quantity * i.unit_price) AS total
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
),
spenders AS (
  SELECT *
  FROM per_customer
  WHERE total > 500000
)
SELECT c.name, c.city, s.total
FROM spenders AS s
JOIN customers AS c ON c.customer_id = s.customer_id
ORDER BY s.total DESC, c.name;
~~~

Each CTE is like a temporary view that exists for this one query, and later steps can use earlier ones. This is how analysts write long queries without getting lost: build one step, run it, check the numbers, then add the next. When a result looks wrong, select from an intermediate step to see where it went wrong.

<!-- viz: query-order -->

Inside every step, the evaluation order is the same as for any query. Thinking in steps also solves the fan-out problem from the joins lesson: aggregate each table at its own grain in its own CTE, then join the small results.

<!-- exercise: above-average | Above the average price -->
Return the `name` and `price` of the products that cost **more than the average price of all products**. Sort by `price` from high to low, then `name`.

~~~sql starter
SELECT name, price
FROM products
WHERE price > 30000
ORDER BY price DESC, name;
~~~

~~~sql solution
SELECT name, price
FROM products
WHERE price > (SELECT AVG(price) FROM products)
ORDER BY price DESC, name;
~~~

<!-- hint: Replace the fixed number with a scalar subquery: `(SELECT AVG(price) FROM products)`. -->
<!-- /exercise -->

<!-- exercise: spend-summary | How much does a customer spend? -->
With a CTE called `per_customer` that holds each customer's total spend on completed orders, return one row with three columns:

- `customers`: how many customers have spent anything,
- `avg_spend`: their average total, rounded to a whole number,
- `top_spend`: the largest total.

~~~sql starter
WITH per_customer AS (
  SELECT o.customer_id,
         SUM(i.quantity * i.unit_price) AS total
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
)
SELECT *
FROM per_customer;
~~~

~~~sql solution
WITH per_customer AS (
  SELECT o.customer_id,
         SUM(i.quantity * i.unit_price) AS total
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
)
SELECT COUNT(*)          AS customers,
       ROUND(AVG(total)) AS avg_spend,
       MAX(total)        AS top_spend
FROM per_customer;
~~~

<!-- hint: The CTE is done. Only the last SELECT changes: aggregate over `per_customer`. -->
<!-- /exercise -->

<!-- exercise: best-month | The best month -->
Which month of 2025 had the highest revenue from completed orders? Return one row with `month` (the first day of the month, as a `DATE`) and `revenue`.

`date_trunc('month', ordered_at)` gives the first moment of the month; add `::DATE` to turn it into a date.

~~~sql starter
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_at)::DATE AS month,
         o.order_id
  FROM orders AS o
)
SELECT *
FROM monthly
LIMIT 5;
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
SELECT month, revenue
FROM monthly
ORDER BY revenue DESC
LIMIT 1;
~~~

<!-- hint: Inside the CTE, join `order_items`, keep completed orders and group by the month. `GROUP BY 1` means "by the first column". -->
<!-- hint: Then sort the months by revenue and keep the first. -->
<!-- /exercise -->

<!-- quiz -->
1. When can a subquery stand where a single value is expected, as in `price > (...)`?
   - [x] When it returns exactly one row and one column
   - [ ] Always
   - [ ] Only when it uses GROUP BY
   > A scalar subquery must produce one value; more rows make the comparison fail.
2. Why is `NOT EXISTS` often safer than `NOT IN` for "no match" questions?
   - [ ] NOT EXISTS is always faster
   - [x] If the subquery returns a NULL, NOT IN is never true, while NOT EXISTS is unaffected
   - [ ] NOT IN is not standard SQL
   > x NOT IN (1, NULL) is NULL, so the row is dropped. NOT EXISTS only checks whether a row exists.
3. What is the main reason to write a CTE instead of nested subqueries?
   - [ ] CTEs are stored permanently in the database
   - [x] Each step gets a name and the steps read from top to bottom, so they can be checked one at a time
   - [ ] Subqueries cannot contain joins
   > A CTE exists only for the query; its value is readability and step-by-step checking.
4. You need the average spend per customer. Why two levels of aggregation?
   - [x] First sum each customer's orders, then average those sums; averaging order lines directly gives the average line, not the average customer
   - [ ] SQL cannot average a sum in one level, but the answer would be the same
   - [ ] To remove NULLs
   > The grain of the average must be the customer, so the data must first be brought to that grain.
<!-- /quiz -->
