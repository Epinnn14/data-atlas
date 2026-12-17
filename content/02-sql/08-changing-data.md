---
title: Creating tables and changing data
level: intermediate
minutes: 35
summary: CREATE TABLE with types and constraints, INSERT, UPDATE and DELETE, how foreign keys protect related rows, transactions that make several changes all-or-nothing, and views and CREATE TABLE AS for saving queries.
---

## Reading is most of the job, but not all of it

Analysts mostly read data. Still, every data job sometimes creates a table: a list of promotions to join against, a cleaned copy of an export, a summary that a dashboard reads. Engineers create and change tables all day. This lesson covers the statements that do that, called **DDL** (data definition: `CREATE`, `ALTER`, `DROP`) and **DML** (data manipulation: `INSERT`, `UPDATE`, `DELETE`).

Every run in this course starts from a fresh copy of the data, so experiment freely: nothing you change survives to the next run.

## CREATE TABLE and constraints

A table is defined by its columns, their types and the rules the data must follow, called **constraints**:

~~~sql run
CREATE TABLE promos (
  code         VARCHAR PRIMARY KEY,
  discount_pct INTEGER NOT NULL CHECK (discount_pct BETWEEN 1 AND 50),
  ends_on      DATE
);

INSERT INTO promos (code, discount_pct, ends_on)
VALUES ('PAGI10', 10, '2025-12-31'),
       ('NEWAPP', 20, NULL);

SELECT * FROM promos;
~~~

| Constraint | Guarantees |
| --- | --- |
| `PRIMARY KEY` | every value is different and not NULL |
| `NOT NULL` | the column always has a value |
| `UNIQUE` | no two rows share the value |
| `CHECK (...)` | the condition holds for every row |
| `REFERENCES t (col)` | the value exists in another table (a foreign key) |

Constraints are the cheapest data quality there is: a bad row is refused when it arrives, instead of being found months later in a report. Try inserting `('PAGI10', 5, NULL)` a second time, or a discount of 80, and read the error.

## INSERT, UPDATE, DELETE

`INSERT` adds rows, either from `VALUES` or from a query (`INSERT INTO t SELECT ...`). `UPDATE` changes columns of the rows that match its `WHERE`; `DELETE` removes them:

~~~sql run
UPDATE products
SET price = price + 2000
WHERE category = 'food';

SELECT name, price
FROM products
WHERE category = 'food'
ORDER BY name;
~~~

The `WHERE` is everything here. `UPDATE products SET price = 0` without it changes every product. A good habit: write the `WHERE` as a `SELECT` first, check that it returns exactly the rows you mean, then turn it into the `UPDATE` or `DELETE`.

## Foreign keys protect related rows

`order_items.order_id` references `orders`. Deleting an order that still has items would leave items pointing at nothing, so the database refuses:

~~~sql run fails
DELETE FROM orders
WHERE status = 'cancelled';
~~~

The fix is to delete the children first, then the parents. In real systems cancelled orders are rarely deleted at all: their status is the record of what happened.

## Transactions: all or nothing

A **transaction** groups statements so that they succeed or fail together. Between `BEGIN` and `COMMIT` the changes are provisional; `ROLLBACK` undoes all of them:

~~~sql run
BEGIN;
DELETE FROM order_items;
ROLLBACK;

SELECT COUNT(*) AS items_still_there
FROM order_items;
~~~

Transactions are what make a bank transfer safe: the money leaves one account and arrives in the other, or neither happens. In data pipelines they make a load either complete or invisible, never half-done.

## Saving queries: views and CREATE TABLE AS

A **view** is a saved query with a name. It stores no data; every time you select from it, its query runs:

~~~sql run
CREATE VIEW completed_orders AS
SELECT *
FROM orders
WHERE status = 'completed';

SELECT payment, COUNT(*) AS orders
FROM completed_orders
GROUP BY payment
ORDER BY orders DESC;
~~~

`CREATE TABLE name AS SELECT ...` instead stores the result as a real table: faster to read, but it does not change when the source data changes until you build it again. Views for definitions everyone should share ("a completed order is..."), tables for results that are expensive to compute. Choosing between the two, and rebuilding tables on a schedule, is the daily work of analytics engineering.

<!-- viz: kopi-erd -->

<!-- exercise: create-promos | A table of promotions -->
Create a table `promos` with three columns: `code` (text, the primary key), `discount_pct` (a whole number that may not be NULL) and `ends_on` (a date). Insert these rows, then return all of them sorted by `code`:

| code | discount_pct | ends_on |
| --- | --- | --- |
| `PAGI10` | 10 | 2025-12-31 |
| `NEWAPP` | 20 | (none) |
| `KOPI5` | 5 | 2025-08-17 |

~~~sql starter
CREATE TABLE promos (
  code VARCHAR PRIMARY KEY
);

SELECT * FROM promos ORDER BY code;
~~~

~~~sql solution
CREATE TABLE promos (
  code         VARCHAR PRIMARY KEY,
  discount_pct INTEGER NOT NULL,
  ends_on      DATE
);

INSERT INTO promos (code, discount_pct, ends_on)
VALUES ('PAGI10', 10, '2025-12-31'),
       ('NEWAPP', 20, NULL),
       ('KOPI5', 5, '2025-08-17');

SELECT * FROM promos ORDER BY code;
~~~

<!-- hint: Add the two columns with their types: `discount_pct INTEGER NOT NULL` and `ends_on DATE`. -->
<!-- hint: A missing date is written `NULL`, without quotes. -->
<!-- /exercise -->

<!-- exercise: remove-cancelled | Remove the cancelled orders -->
Delete every **cancelled** order and its items, in an order the foreign key allows. Then return each remaining `status` with its number of orders as `orders`, sorted by `status`.

~~~sql starter
DELETE FROM orders
WHERE status = 'cancelled';

SELECT status, COUNT(*) AS orders
FROM orders
GROUP BY status
ORDER BY status;
~~~

~~~sql solution
DELETE FROM order_items
WHERE order_id IN (SELECT order_id FROM orders WHERE status = 'cancelled');

DELETE FROM orders
WHERE status = 'cancelled';

SELECT status, COUNT(*) AS orders
FROM orders
GROUP BY status
ORDER BY status;
~~~

<!-- hint: The items point at the orders, so they must go first. -->
<!-- hint: `DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE status = 'cancelled')`. -->
<!-- /exercise -->

<!-- quiz -->
1. Which constraint makes the database refuse a discount of 80% when the rule is "1 to 50"?
   - [ ] NOT NULL
   - [ ] PRIMARY KEY
   - [x] CHECK (discount_pct BETWEEN 1 AND 50)
   > CHECK enforces any condition on the values of a row.
2. What does `UPDATE products SET price = price + 2000` do without a WHERE?
   - [ ] Nothing, WHERE is required
   - [x] Raises the price of every product
   - [ ] Raises the price of the first product
   > UPDATE and DELETE apply to every row unless WHERE limits them.
3. Why does `DELETE FROM orders WHERE status = 'cancelled'` fail on this data?
   - [x] Those orders still have rows in order_items that reference them
   - [ ] Orders can never be deleted
   - [ ] status is not a column
   > A foreign key keeps children from pointing at missing parents; delete the children first.
4. What does ROLLBACK do?
   - [ ] Repeats the last statement
   - [x] Undoes every change made since BEGIN
   - [ ] Deletes the table
   > A transaction is all or nothing: COMMIT keeps the changes, ROLLBACK discards them.
5. What is the difference between a view and a table made with CREATE TABLE AS?
   - [x] A view stores the query and runs it each time; the table stores the result once
   - [ ] A view is faster to read
   - [ ] There is none
   > Views stay current but compute every time; tables are fast but must be rebuilt when sources change.
<!-- /quiz -->
