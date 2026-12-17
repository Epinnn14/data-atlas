---
title: Filtering rows with WHERE
level: beginner
minutes: 30
summary: Conditions with comparisons, AND, OR and NOT, the shortcuts IN, BETWEEN and LIKE, why NULL needs IS NULL, and CASE for putting values into categories.
---

## WHERE keeps the rows that pass

`WHERE` takes a condition and keeps only the rows for which it is true. It runs right after `FROM`, before anything is computed or counted.

~~~sql run
SELECT order_id, ordered_at, status, payment
FROM orders
WHERE status = 'cancelled'
ORDER BY ordered_at
LIMIT 10;
~~~

Text values go in **single** quotes: `'cancelled'`. Double quotes mean a column name in SQL, so `"cancelled"` would look for a column. Text comparison is exact: `'Cancelled'` with a capital C matches nothing here.

The comparison operators are `=`, `<>` (not equal; `!=` also works), `<`, `<=`, `>` and `>=`. They work on numbers, text (alphabetical order) and dates:

~~~sql run
SELECT order_id, ordered_at
FROM orders
WHERE ordered_at >= '2025-12-24'
ORDER BY ordered_at;
~~~

## AND, OR, NOT

Combine conditions with `AND` (both must hold), `OR` (at least one) and `NOT`. `AND` binds tighter than `OR`, exactly like `×` before `+`, so mixing them without brackets is a classic bug:

~~~sql run
-- Meant: completed orders paid by card or cash
SELECT COUNT(*) AS wrong
FROM orders
WHERE status = 'completed' AND payment = 'card' OR payment = 'cash';

SELECT COUNT(*) AS right
FROM orders
WHERE status = 'completed' AND (payment = 'card' OR payment = 'cash');
~~~

The first query reads as `(completed AND card) OR cash`, so it also counts cancelled cash orders. When a condition mixes `AND` and `OR`, always write the brackets.

## Shortcuts: IN, BETWEEN, LIKE

- `x IN ('a', 'b', 'c')` is a short way to write `x = 'a' OR x = 'b' OR x = 'c'`.
- `x BETWEEN a AND b` means `x >= a AND x <= b`, both ends included.
- `x LIKE 'pattern'` matches text, where `%` stands for any run of characters and `_` for exactly one. `ILIKE` is the same but ignores capitals.

~~~sql run
SELECT name, category, price
FROM products
WHERE category IN ('coffee', 'non-coffee')
  AND price BETWEEN 25000 AND 32000
  AND name ILIKE '%latte%';
~~~

Be careful with `BETWEEN` and timestamps. `ordered_at BETWEEN '2025-03-01' AND '2025-03-31'` stops at midnight at the **start** of 31 March and misses that whole day. For time ranges use a half-open interval: `>=` the first moment, `<` the first moment after.

~~~sql run
SELECT COUNT(*) AS march_orders
FROM orders
WHERE ordered_at >= '2025-03-01'
  AND ordered_at <  '2025-04-01';
~~~

## NULL: unknown, not empty

`NULL` marks a value that is missing or unknown. It is not zero and not an empty text: it is "we do not know". Any comparison with an unknown value gives an unknown result, so `channel = NULL` is never true, and neither is `channel <> 'instagram'` for a customer whose channel is NULL.

<!-- viz: null-logic -->

Test for missing values with `IS NULL` and `IS NOT NULL`:

~~~sql run
SELECT name, city, channel
FROM customers
WHERE channel IS NULL;
~~~

This matters every time you filter. "Customers who did not come from Instagram" written as `channel <> 'instagram'` silently drops the nine customers whose channel is unknown. Decide whether they belong in the answer, and write `channel <> 'instagram' OR channel IS NULL` if they do.

## CASE: putting values into categories

`CASE` is SQL's if-then-else. It checks each `WHEN` in turn and returns the first match; `ELSE` covers everything else (without it, the result is NULL):

~~~sql run
SELECT name,
       price,
       CASE
         WHEN price < 25000 THEN 'budget'
         WHEN price < 35000 THEN 'regular'
         ELSE 'premium'
       END AS price_band
FROM products
ORDER BY price, name;
~~~

Because the conditions are checked in order, the second one does not need `price >= 25000`: any row that reaches it has already failed the first.

<!-- exercise: december-problems | Problem orders in December -->
List the orders from **December 2025** that were **cancelled or refunded**. Return `order_id`, `ordered_at` and `status`, oldest first.

~~~sql starter
SELECT order_id, ordered_at, status
FROM orders
WHERE status = 'cancelled';
~~~

~~~sql solution
SELECT order_id, ordered_at, status
FROM orders
WHERE status IN ('cancelled', 'refunded')
  AND ordered_at >= '2025-12-01'
  AND ordered_at <  '2026-01-01'
ORDER BY ordered_at;
~~~

<!-- hint: `status IN ('cancelled', 'refunded')` covers both statuses. -->
<!-- hint: For the month, use `ordered_at >= '2025-12-01' AND ordered_at < '2026-01-01'`, and finish with `ORDER BY ordered_at`. -->
<!-- /exercise -->

<!-- exercise: unknown-channel | Customers with no channel -->
Kopi Kita does not know how some customers found it. Return the `name` and `city` of those customers, sorted by `name`.

~~~sql starter
SELECT name, city
FROM customers
WHERE channel = NULL
ORDER BY name;
~~~

~~~sql solution
SELECT name, city
FROM customers
WHERE channel IS NULL
ORDER BY name;
~~~

<!-- hint: `= NULL` is never true. Missing values are found with `IS NULL`. -->
<!-- /exercise -->

<!-- exercise: price-bands | Price bands -->
Return every product's `name`, `price` and a column `band` that is `'under 25k'` when the price is below 25 000, `'25k to 35k'` when it is below 35 000, and `'35k and up'` otherwise. Sort by `price` and then `name`.

~~~sql starter
SELECT name, price
FROM products
ORDER BY price, name;
~~~

~~~sql solution
SELECT name,
       price,
       CASE
         WHEN price < 25000 THEN 'under 25k'
         WHEN price < 35000 THEN '25k to 35k'
         ELSE '35k and up'
       END AS band
FROM products
ORDER BY price, name;
~~~

<!-- hint: Follow the CASE example above and change the labels. End it with `END AS band`. -->
<!-- /exercise -->

<!-- quiz -->
1. What does `WHERE status = 'completed' AND payment = 'card' OR payment = 'cash'` keep?
   - [ ] Completed orders paid by card or by cash
   - [x] Completed card orders, plus every cash order whatever its status
   - [ ] Nothing, the condition is invalid
   > AND binds tighter than OR. Brackets around the OR part give the intended meaning.
2. Which condition finds customers whose channel is missing?
   - [ ] `channel = NULL`
   - [ ] `channel = ''`
   - [x] `channel IS NULL`
   > Comparing with NULL gives NULL, which WHERE treats as not true. IS NULL is the test for missing values.
3. Why is `ordered_at BETWEEN '2025-03-01' AND '2025-03-31'` a bug for a timestamp column?
   - [x] It ends at the first moment of 31 March, so orders later that day are missed
   - [ ] BETWEEN does not work on timestamps
   - [ ] It includes April
   > '2025-03-31' becomes midnight. Use >= the start and < the start of the next month.
4. `channel <> 'instagram'` is used to find customers who did not come from Instagram. Which customers are missing from the result?
   - [ ] Those from Instagram
   - [x] Those whose channel is NULL
   - [ ] None
   > NULL <> 'instagram' is NULL, not TRUE, so those rows are dropped.
5. A `CASE` has no `ELSE`, and a row matches none of the `WHEN`s. What does it return?
   - [ ] An error
   - [ ] An empty text
   - [x] NULL
   > Without ELSE, CASE falls back to NULL.
<!-- /quiz -->
