---
title: Slowly changing dimensions
level: advanced
minutes: 35
summary: What to do when a dimension's attributes change over time, type 1 (overwrite) and type 2 (add a row with validity dates), how to apply a type 2 change in SQL, and joining facts to the version that was true at the time.
---

## Dimensions change

A customer moves from Bandung to Jakarta. A product gets a new price. A store changes its opening hours. Dimension rows describe things, and things change, slowly and irregularly. The question is what the warehouse should remember:

- If a customer moves, should last year's sales count for Bandung (where they lived then) or Jakarta (where they live now)?
- If the menu price changes, should a report on old sales show the old price?

These are **slowly changing dimensions** (SCD), and the classic answers are numbered.

<!-- viz: scd -->

## Type 1: overwrite

Replace the old value. Simple, no history: every report, past ones included, now shows the new value. Right for corrections (a misspelt name) and for attributes nobody analyses over time.

## Type 2: add a new row

Keep the old row but mark it as ended, and add a new row with the new value. Each row carries:

- `valid_from` and `valid_to`: the period it was true (`valid_to` NULL for the current row),
- `is_current`: a flag for "the latest version", which most queries want,
- a **surrogate key** of its own, because one product now has several rows.

Type 2 keeps history exactly, at the cost of more rows and more careful joins. It is the usual choice for attributes analysed over time: a customer's city or segment, a store's manager, a product's category or list price.

(There are other types, such as type 3, which keeps the previous value in an extra column, but types 1 and 2 cover most real cases.)

## Applying a type 2 change

A change is two statements, and they belong in one transaction so the dimension is never seen half-changed:

~~~sql run
CREATE TABLE dim_product AS
SELECT product_id, name, category, price,
       DATE '2025-01-01' AS valid_from,
       CAST(NULL AS DATE) AS valid_to,
       TRUE AS is_current
FROM products;

BEGIN;
UPDATE dim_product
SET valid_to = DATE '2025-10-01', is_current = FALSE
WHERE product_id = 6 AND is_current;

INSERT INTO dim_product
SELECT product_id, name, category, 38000, DATE '2025-10-01', NULL, TRUE
FROM products
WHERE product_id = 6;
COMMIT;

SELECT *
FROM dim_product
WHERE product_id = 6
ORDER BY valid_from;
~~~

## Joining to the version that was true

With type 2, a fact must join to the row that was valid **on the fact's date**, not just on the product id, or each sale would match both versions:

```sql
JOIN dim_product AS p
  ON p.product_id = f.product_id
 AND f.sale_date >= p.valid_from
 AND (p.valid_to IS NULL OR f.sale_date < p.valid_to)
```

`valid_to` is exclusive: a row valid from 1 January to 1 October covers up to the last moment of 30 September. Using the same convention everywhere, start included and end excluded, means consecutive versions never overlap and never leave a gap.

Warehouses often build type 2 dimensions automatically from **snapshots**: dbt's snapshot feature, for example, compares today's source rows with yesterday's and writes the validity columns for you.

<!-- exercise: scd2-change | Record a customer's move -->
Build `dim_customer` from `customers` with the columns `customer_id`, `name`, `city`, `valid_from` (each customer's `signup_date`), `valid_to` (NULL) and `is_current` (TRUE). Customer 2 moves to `'Bandung'` on `2025-09-01`: record it as a type 2 change. Then return all of customer 2's rows with `customer_id`, `city`, `valid_from`, `valid_to` and `is_current`, oldest first.

~~~sql starter
CREATE TABLE dim_customer AS
SELECT customer_id, name, city,
       signup_date AS valid_from,
       CAST(NULL AS DATE) AS valid_to,
       TRUE AS is_current
FROM customers;

UPDATE dim_customer
SET city = 'Bandung'
WHERE customer_id = 2;

SELECT customer_id, city, valid_from, valid_to, is_current
FROM dim_customer
WHERE customer_id = 2
ORDER BY valid_from;
~~~

~~~sql solution
CREATE TABLE dim_customer AS
SELECT customer_id, name, city,
       signup_date AS valid_from,
       CAST(NULL AS DATE) AS valid_to,
       TRUE AS is_current
FROM customers;

BEGIN;
UPDATE dim_customer
SET valid_to = DATE '2025-09-01', is_current = FALSE
WHERE customer_id = 2 AND is_current;

INSERT INTO dim_customer
SELECT customer_id, name, 'Bandung', DATE '2025-09-01', NULL, TRUE
FROM customers
WHERE customer_id = 2;
COMMIT;

SELECT customer_id, city, valid_from, valid_to, is_current
FROM dim_customer
WHERE customer_id = 2
ORDER BY valid_from;
~~~

<!-- hint: The starter is type 1: it overwrites. Close the current row instead (`valid_to`, `is_current = FALSE`). -->
<!-- hint: Then insert a new row for customer 2 with the new city, `valid_from` 2025-09-01 and `is_current` TRUE. -->
<!-- /exercise -->

<!-- quiz -->
1. A product's name had a typo, now fixed. Which SCD type fits?
   - [x] Type 1: overwrite, because the old value was never true
   - [ ] Type 2: add a row
   - [ ] Delete the product
   > Corrections are not history; overwriting is right.
2. A customer moves city, and the business wants sales reported by where customers lived at the time. Which type?
   - [ ] Type 1
   - [x] Type 2
   - [ ] Neither, cities never change
   > Type 2 keeps every version with the period it was true.
3. Why does a type 2 dimension need a surrogate key?
   - [ ] To save space
   - [x] One business key (product 6) now has several rows, so it no longer identifies one row
   - [ ] Surrogate keys sort faster
   > Each version needs its own identity.
4. A fact is joined to a type 2 dimension on the product id only. What happens?
   - [ ] Nothing, the join is correct
   - [x] Each fact matches every version of the product, so totals are counted several times
   - [ ] Only current rows match
   > Join on the id and on the date falling inside the row's validity period.
<!-- /quiz -->
