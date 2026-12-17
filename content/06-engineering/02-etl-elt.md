---
title: ETL, ELT and loads you can run twice
level: intermediate
minutes: 35
summary: Extract, transform and load in either order, staging layers, full and incremental loads with a watermark, and idempotent loads with upserts, so that rerunning a failed job never duplicates or loses data.
---

## Moving data on a schedule

A pipeline copies data from where it is made to where it is analysed, again and again. Three steps, in one of two orders:

- **ETL** (extract, transform, load): clean and reshape the data on the way, then load the result. Common when storage was expensive and for sensitive data that must be filtered before it lands.
- **ELT** (extract, load, transform): load the raw data first, then transform it inside the warehouse with SQL. The usual approach today: warehouses are cheap and fast, the raw data is kept, and transformations can be rerun and changed later.

<!-- viz: data-lifecycle -->

## Layers

An ELT warehouse is organised in layers, each built from the one before:

1. **Raw** (or bronze, landing): exactly what the source sent, never edited. If a transformation was wrong, you rebuild from here.
2. **Staging** (silver): one model per source table, with types fixed, columns renamed and duplicates removed, like the cleaning lesson.
3. **Marts** (gold): the star schemas and summary tables that dashboards and analysts read.

## Full or incremental

A **full load** copies the whole source each time. Simple and always correct, but slow for big tables. An **incremental load** copies only what is new or changed since the last run. It needs a **watermark**: a column that tells what is new (`updated_at`, an increasing id) and the value reached last time.

Incremental loads have edge cases. Rows can arrive late, with timestamps before the watermark. Rows can be updated after they were loaded (an order refunded a week later). A common defence is to reload a window that overlaps the previous one ("everything from the last three days") and make the load safe to repeat.

## Idempotent loads

A pipeline will fail halfway one day, and someone will run it again. A load is **idempotent** when running it twice leaves the same result as running it once. A plain `INSERT` is not: the second run duplicates every row. Two standard patterns are:

- **Upsert** (merge): insert new rows, replace rows whose key already exists. DuckDB writes it `INSERT OR REPLACE INTO`; other databases have `MERGE` or `INSERT ... ON CONFLICT`.
- **Delete and insert**: delete the slice being loaded (for example one day), then insert it again, in one transaction.

~~~sql run
CREATE TABLE wh_orders (
  order_id INTEGER PRIMARY KEY, customer_id INTEGER, store_id INTEGER,
  ordered_at TIMESTAMP, status VARCHAR, payment VARCHAR
);
-- the warehouse was loaded up to the end of November
INSERT INTO wh_orders SELECT * FROM orders WHERE ordered_at < '2025-12-01';

-- today's batch overlaps the last load by a few days, on purpose
CREATE TABLE batch AS SELECT * FROM orders WHERE ordered_at >= '2025-11-25';

INSERT OR REPLACE INTO wh_orders SELECT * FROM batch;
INSERT OR REPLACE INTO wh_orders SELECT * FROM batch;   -- a rerun changes nothing

SELECT COUNT(*) AS orders, MAX(ordered_at) AS newest FROM wh_orders;
~~~

Six hundred orders, the same as the source, even though the batch overlapped and was loaded twice. Change `INSERT OR REPLACE` to a plain `INSERT` and the first load fails on the primary key; without a primary key it would silently duplicate the overlap. Keys in the warehouse are what make safe reloads possible.

<!-- exercise: delete-insert | An idempotent daily load -->
The warehouse table `daily_sales` has one row per store and day. Write a load for **2025-12-12** using the delete-and-insert pattern, so that running it twice gives the same table. The starter builds the table with the days before and has a load that is not idempotent. Fix the load, run it **twice**, then return `day`, `store_id` and `revenue` for `2025-12-12`, sorted by `store_id`.

~~~sql starter
CREATE TABLE daily_sales AS
SELECT o.ordered_at::DATE AS day, o.store_id, SUM(i.quantity * i.unit_price) AS revenue
FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed' AND o.ordered_at < '2025-12-12'
GROUP BY 1, 2;

-- the load, run twice
INSERT INTO daily_sales
SELECT o.ordered_at::DATE, o.store_id, SUM(i.quantity * i.unit_price)
FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed' AND o.ordered_at::DATE = DATE '2025-12-12'
GROUP BY 1, 2;
INSERT INTO daily_sales
SELECT o.ordered_at::DATE, o.store_id, SUM(i.quantity * i.unit_price)
FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed' AND o.ordered_at::DATE = DATE '2025-12-12'
GROUP BY 1, 2;

SELECT day, store_id, revenue
FROM daily_sales
WHERE day = DATE '2025-12-12'
ORDER BY store_id;
~~~

~~~sql solution
CREATE TABLE daily_sales AS
SELECT o.ordered_at::DATE AS day, o.store_id, SUM(i.quantity * i.unit_price) AS revenue
FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed' AND o.ordered_at < '2025-12-12'
GROUP BY 1, 2;

-- the load, run twice: delete the day, then insert it
BEGIN;
DELETE FROM daily_sales WHERE day = DATE '2025-12-12';
INSERT INTO daily_sales
SELECT o.ordered_at::DATE, o.store_id, SUM(i.quantity * i.unit_price)
FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed' AND o.ordered_at::DATE = DATE '2025-12-12'
GROUP BY 1, 2;
COMMIT;

BEGIN;
DELETE FROM daily_sales WHERE day = DATE '2025-12-12';
INSERT INTO daily_sales
SELECT o.ordered_at::DATE, o.store_id, SUM(i.quantity * i.unit_price)
FROM orders AS o JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed' AND o.ordered_at::DATE = DATE '2025-12-12'
GROUP BY 1, 2;
COMMIT;

SELECT day, store_id, revenue
FROM daily_sales
WHERE day = DATE '2025-12-12'
ORDER BY store_id;
~~~

<!-- hint: Before each insert, `DELETE FROM daily_sales WHERE day = DATE '2025-12-12'`. -->
<!-- hint: Wrap the delete and the insert in `BEGIN; ... COMMIT;` so nobody ever sees the day missing. -->
<!-- /exercise -->

<!-- quiz -->
1. What is the main difference between ETL and ELT?
   - [x] ELT loads the raw data first and transforms it inside the warehouse; ETL transforms before loading
   - [ ] ELT does not transform data
   - [ ] ETL is only for streaming
   > Keeping the raw data in the warehouse lets you fix and rerun transformations later.
2. A load inserts yesterday's orders. It fails halfway and is rerun. With a plain INSERT and no keys, what happens?
   - [ ] Nothing, databases ignore duplicates
   - [x] The rows from the first, partial run are duplicated
   - [ ] The second run is skipped
   > Make loads idempotent: upsert on a key, or delete the slice and insert it again.
3. Why let an incremental load overlap the previous one?
   - [ ] To make it slower
   - [x] Late or updated rows with older timestamps are picked up, and an idempotent load makes the overlap harmless
   - [ ] Because watermarks are unreliable by design
   > Overlap plus idempotency is the common defence against late data.
4. Why keep a raw layer that is never edited?
   - [x] When a transformation turns out to be wrong, everything can be rebuilt from the original data
   - [ ] Raw data is faster to query
   - [ ] Dashboards read the raw layer
   > Raw is the record of what the source actually sent.
<!-- /quiz -->
