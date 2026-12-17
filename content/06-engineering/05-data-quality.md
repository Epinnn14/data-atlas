---
title: Data quality, tests and analytics engineering
level: advanced
minutes: 40
summary: The dimensions of data quality, data tests written as queries that return failing rows, the tests every model should have, freshness checks, data contracts, and how dbt brings software practices to SQL.
---

## Wrong data is worse than no data

A dashboard that is down gets noticed. A dashboard with wrong numbers gets used. Data quality work makes sure the second one is rare and caught early, before decisions are made on it.

Quality has several **dimensions**, and each fails differently:

- **Completeness**: are values or rows missing? (customers without a city, a store that stopped sending)
- **Uniqueness**: are rows duplicated? (an order loaded twice)
- **Validity**: do values follow the rules? (a status outside the allowed list, a negative quantity)
- **Consistency**: do related data agree? (an order for a store that does not exist)
- **Timeliness**: is the data fresh? (the newest order is a month old)
- **Accuracy**: does it match reality? (the hardest: it needs a comparison with the source or the world)

## A test is a query that returns failing rows

The simplest and most widely used convention: write each rule as a query that returns the rows **breaking** it. Zero rows means the test passes; any rows are the evidence for what went wrong.

<!-- viz: quality-checks -->

~~~sql run
-- unique: no order id twice
SELECT order_id, COUNT(*) AS copies
FROM orders
GROUP BY order_id
HAVING COUNT(*) > 1;
~~~

~~~sql run
-- freshness: how old is each store's newest order, at the end of the data?
SELECT s.city, s.area,
       MAX(o.ordered_at)::DATE AS newest_order,
       date_diff('day', MAX(o.ordered_at)::DATE, DATE '2025-12-31') AS days_old
FROM stores AS s
LEFT JOIN orders AS o ON o.store_id = s.store_id
GROUP BY s.city, s.area
ORDER BY days_old DESC;
~~~

The second query finds what the December analysis suspected: Medan's newest order is from 28 November. A freshness test with a threshold of a few days would have raised an alert a month earlier.

## The tests every model should have

These four cover most problems, and tools generate them from one line of configuration:

1. **unique** on the primary key,
2. **not_null** on the key and on columns that must always be filled,
3. **accepted_values** for columns with a fixed list (status, payment),
4. **relationships**: every foreign key value exists in the table it points to.

Add **freshness** on every source, and a few business rules (revenue is never negative, an order's items exist). Run the tests after every load, and stop the pipeline when an important one fails.

## Analytics engineering and dbt

**dbt** (data build tool) brought software engineering practice to warehouse SQL, and with it the job of **analytics engineer**. In a dbt project:

- each model is a `SELECT` in its own file; dbt turns it into a table or view, in the right order, by reading `ref('stg_orders')` references between models (the DAG of the orchestration lesson, built for you);
- tests are declared next to the models (`unique`, `not_null`, `accepted_values`, `relationships`, plus your own SQL tests);
- documentation and lineage graphs are generated from the project;
- everything lives in Git, is reviewed in pull requests and runs in CI, like application code.

## Data contracts

Many quality problems start upstream: an app team renames a column, and the pipeline breaks or, worse, fills it with NULLs. A **data contract** is an agreement between the producer of data and its consumers about the schema, meaning and freshness of a dataset, checked automatically, so that a breaking change is caught when it is made rather than when a dashboard goes wrong.

<!-- exercise: test-suite | A test suite in one query -->
Write one query that runs four tests on `orders` and returns one row per test with the columns `test` and `failures` (the number of rows breaking it), in this order:

1. `'unique_order_id'`: order ids that appear more than once,
2. `'not_null_customer_id'`: orders without a customer,
3. `'accepted_status'`: orders whose status is not `completed`, `cancelled` or `refunded`,
4. `'store_exists'`: orders whose `store_id` is not in `stores`.

~~~sql starter
SELECT 'unique_order_id' AS test, COUNT(*) AS failures
FROM orders;
~~~

~~~sql solution
SELECT 'unique_order_id' AS test,
       (SELECT COUNT(*) FROM (SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*) > 1)) AS failures
UNION ALL
SELECT 'not_null_customer_id', (SELECT COUNT(*) FROM orders WHERE customer_id IS NULL)
UNION ALL
SELECT 'accepted_status', (SELECT COUNT(*) FROM orders WHERE status NOT IN ('completed', 'cancelled', 'refunded'))
UNION ALL
SELECT 'store_exists', (SELECT COUNT(*) FROM orders AS o WHERE NOT EXISTS (SELECT 1 FROM stores AS s WHERE s.store_id = o.store_id));
~~~

<!-- hint: Write each test as a scalar subquery that counts failing rows, and stack the four rows with `UNION ALL`. -->
<!-- hint: `UNION ALL` keeps the rows in the order they are written. -->
<!-- /exercise -->

<!-- quiz -->
1. A store stopped sending data a month ago. Which quality dimension is broken, and which test catches it?
   - [x] Timeliness; a freshness test on the newest order per store
   - [ ] Uniqueness; a unique test
   - [ ] Validity; accepted values
   > Freshness tests compare the newest timestamp with the expected delay.
2. What does a data test written as a query return when the data is fine?
   - [ ] TRUE
   - [x] Zero rows
   - [ ] The whole table
   > The rows it returns are the evidence of what broke the rule.
3. What does dbt's `ref('stg_orders')` give you besides the table name?
   - [ ] Faster SQL
   - [x] The dependency between models, so dbt builds them in the right order and draws the lineage
   - [ ] Automatic data cleaning
   > The DAG is derived from the references.
4. An app team renames a column and the pipeline silently loads NULLs. What prevents this?
   - [x] A data contract checked automatically when the producer changes the schema
   - [ ] A bigger warehouse
   - [ ] Running the pipeline more often
   > Contracts move the check to where the change is made.
<!-- /quiz -->
