---
title: Counting and summing with GROUP BY
level: beginner
minutes: 30
summary: Aggregate functions (COUNT, SUM, AVG, MIN, MAX), how NULL affects them, GROUP BY for one row per group, HAVING to filter groups, and FILTER for several counts in one pass.
---

## Aggregates turn many rows into one

An **aggregate function** reads a whole column and returns one value:

| Function | Returns |
| --- | --- |
| `COUNT(*)` | the number of rows |
| `COUNT(col)` | the number of rows where `col` is not NULL |
| `COUNT(DISTINCT col)` | the number of different non-NULL values |
| `SUM(col)`, `AVG(col)` | the total and the mean, ignoring NULLs |
| `MIN(col)`, `MAX(col)` | the smallest and largest value |

~~~sql run
SELECT COUNT(*)            AS customers,
       COUNT(channel)      AS with_channel,
       COUNT(DISTINCT city) AS cities,
       MIN(signup_date)    AS first_signup,
       MAX(signup_date)    AS last_signup
FROM customers;
~~~

`COUNT(*)` and `COUNT(channel)` differ by exactly the customers whose channel is NULL. Every aggregate except `COUNT(*)` skips NULLs, which is usually what you want, but be aware of it: `AVG` of a column with missing values is the average of the known values only.

## GROUP BY: one row per group

Questions such as "how many orders per status?" need one number **per group**. `GROUP BY` sorts the rows into groups with equal values, and the aggregates are then computed per group:

<!-- viz: group-by -->

~~~sql run
SELECT status,
       COUNT(*) AS orders
FROM orders
GROUP BY status
ORDER BY orders DESC;
~~~

The rule that follows from this: every column in `SELECT` must either be in `GROUP BY` or be inside an aggregate. Writing `SELECT status, payment, COUNT(*) ... GROUP BY status` fails, because one row per status cannot show the many different payments in that group. Either group by both, or aggregate the second one.

You can group by several columns and by expressions. DuckDB also accepts `GROUP BY ALL`, which groups by every column in `SELECT` that is not an aggregate; handy, but other databases may not have it.

~~~sql run
SELECT status,
       payment,
       COUNT(*) AS orders
FROM orders
GROUP BY status, payment
ORDER BY status, orders DESC;
~~~

## WHERE before, HAVING after

`WHERE` filters **rows** before they are grouped; `HAVING` filters **groups** after the aggregates are computed. So a condition on a total belongs in `HAVING`:

~~~sql run
-- payment methods with at least 100 completed orders
SELECT payment,
       COUNT(*) AS orders
FROM orders
WHERE status = 'completed'
GROUP BY payment
HAVING COUNT(*) >= 100
ORDER BY orders DESC;
~~~

Read it in evaluation order: take `orders`, keep completed ones, group by payment, keep groups with at least 100 rows, then pick the columns and sort. Putting `COUNT(*) >= 100` in `WHERE` is an error, because at that point no groups exist yet.

## Several counts at once: FILTER

To count different things in one pass, add `FILTER (WHERE ...)` to an aggregate. It is cleaner than a `CASE` inside a `SUM`, and it reads like the question:

~~~sql run
SELECT payment,
       COUNT(*)                                  AS all_orders,
       COUNT(*) FILTER (WHERE status = 'completed') AS completed,
       ROUND(100.0 * COUNT(*) FILTER (WHERE status <> 'completed') / COUNT(*), 1) AS problem_pct
FROM orders
GROUP BY payment
ORDER BY all_orders DESC;
~~~

Note the `100.0`: in many databases dividing two integers gives an integer, so `3 / 40` would be `0`. Multiplying by a decimal first keeps the fraction. `ROUND(x, 1)` keeps one decimal place.

<!-- exercise: orders-per-payment | Completed orders per payment method -->
Count the **completed** orders per payment method. Return `payment` and `orders`, with the most used method first.

~~~sql starter
SELECT payment, COUNT(*) AS orders
FROM orders;
~~~

~~~sql solution
SELECT payment,
       COUNT(*) AS orders
FROM orders
WHERE status = 'completed'
GROUP BY payment
ORDER BY orders DESC;
~~~

<!-- hint: The starter fails because `payment` is neither grouped nor aggregated. Add `GROUP BY payment`. -->
<!-- hint: Only completed orders: that is a `WHERE` condition, before `GROUP BY`. -->
<!-- /exercise -->

<!-- exercise: category-prices | Prices per category -->
For each product `category`, return the number of products as `products` and the average price, rounded to a whole number, as `avg_price`. Keep only categories with **at least two** products, and sort by `avg_price` from high to low.

~~~sql starter
SELECT category
FROM products
GROUP BY category;
~~~

~~~sql solution
SELECT category,
       COUNT(*)          AS products,
       ROUND(AVG(price)) AS avg_price
FROM products
GROUP BY category
HAVING COUNT(*) >= 2
ORDER BY avg_price DESC;
~~~

<!-- hint: `ROUND(AVG(price))` rounds the average to a whole number. -->
<!-- hint: "At least two products" is a condition on a group, so it goes in `HAVING`. -->
<!-- /exercise -->

<!-- quiz -->
1. `customers` has 120 rows and 9 of them have no channel. What is `COUNT(channel)`?
   - [ ] 120
   - [x] 111
   - [ ] 9
   > COUNT of a column skips NULLs; COUNT(*) counts every row.
2. Why does `SELECT status, payment, COUNT(*) FROM orders GROUP BY status` fail?
   - [x] payment is neither grouped nor aggregated, and a status group holds many different payments
   - [ ] COUNT(*) cannot be used with GROUP BY
   - [ ] status must come after payment
   > Every selected column must be in GROUP BY or inside an aggregate.
3. Where does a condition on `SUM(quantity)` belong?
   - [ ] WHERE
   - [x] HAVING
   - [ ] ORDER BY
   > Aggregates exist only after grouping, and HAVING is the filter that runs then.
4. What does `SELECT 3 / 40` give in a database that does integer division, and how do you avoid it?
   - [x] 0; multiply by 100.0 or cast to a decimal before dividing
   - [ ] 0.075; nothing to avoid
   - [ ] An error; use ROUND
   > Integer division drops the fraction. Make one side a decimal first.
5. What does `COUNT(*) FILTER (WHERE status = 'completed')` count?
   - [ ] All orders, then removes the completed ones
   - [x] Only the rows of the group whose status is completed
   - [ ] The number of different statuses
   > FILTER restricts which rows one aggregate sees, without affecting the other columns.
<!-- /quiz -->
