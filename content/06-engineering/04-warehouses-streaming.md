---
title: Warehouses, lakes and streaming
level: advanced
minutes: 35
summary: OLTP and OLAP systems, what makes a data warehouse fast, data lakes and the lakehouse, distributed processing with Spark, and streaming data with Kafka and time windows.
---

## Two kinds of databases

The database behind the till and the one behind the dashboard do different work:

| | OLTP (transactions) | OLAP (analytics) |
| --- | --- | --- |
| Typical query | read or write one order | sum a year of orders by city |
| Rows per query | a few | millions |
| Storage | by row | by column |
| Design | normalised | star schemas, wide tables |
| Examples | PostgreSQL, MySQL, SQL Server | BigQuery, Snowflake, Redshift, Databricks SQL, ClickHouse, DuckDB |

Running analytics on the OLTP database slows the business down; running the till on an OLAP system would be slow for the opposite reason. So data is copied from one to the other, which is what the pipelines of the previous lessons do.

## What makes a warehouse fast

- **Column storage and compression**, as with Parquet: only the needed columns are read.
- **Massively parallel processing**: the data is split across many machines or cores, each computes a partial answer, and the partial answers are combined.
- **Partitioning and clustering**: data organised by date or another common filter, so whole blocks can be skipped.
- **Separate storage and compute** (in cloud warehouses): data sits cheaply in object storage, and you pay for computers only while queries run. This makes the **cost of a query** proportional to the data it scans: selecting three columns of one month instead of `SELECT *` over all history is both faster and cheaper.

## Lakes and lakehouses

A **data lake** is cheap storage (such as Amazon S3 or Google Cloud Storage) holding files of every kind: Parquet tables, JSON logs, images. Flexible and cheap, but plain files lack what databases provide: transactions, updates, a reliable schema. A **lakehouse** adds those on top of the files with an open table format (Delta Lake, Apache Iceberg, Apache Hudi), so the same files can be queried like warehouse tables by several engines.

## Spark: when one machine is not enough

**Apache Spark** splits a job over a cluster of machines. Its DataFrame API and Spark SQL look much like pandas and SQL; the difference is underneath: data is divided into partitions, and operations that need data from several partitions (a `GROUP BY`, a join) **shuffle** rows across the network, which is the expensive part. Many companies never need it: a single DuckDB or pandas process handles tens of gigabytes comfortably. Reach for a cluster when the data, not the habit, requires it.

## Streaming

Batch pipelines run on a schedule and see data minutes or hours late. Some uses need seconds: fraud checks on payments, a live count of orders in the app, stock levels. **Streaming** processes events as they arrive.

The usual backbone is a log such as **Apache Kafka**: producers append events to a **topic**, the log keeps them in order for days, and any number of consumers read them at their own pace. Processing engines (Flink, Spark Structured Streaming, Kafka Streams) compute results continuously.

A stream has no end, so "count the orders" needs a time window:

<!-- viz: stream-windows -->

Two practical issues appear immediately. Events arrive **late or out of order** (a phone was offline), so systems distinguish the time an event happened from the time it arrived and keep windows open a little while for stragglers. And results can be updated after first being shown. Batch on a short schedule (every five minutes) is often good enough, and much simpler; streaming is worth it when seconds matter.

In SQL, a tumbling window is a truncated timestamp, the same idea as `date_trunc`, with any width:

~~~sql run
SELECT time_bucket(INTERVAL '15 minutes', event_time) AS window_start,
       COUNT(*) AS events,
       COUNT(*) FILTER (WHERE event_name = 'purchase') AS purchases
FROM events
WHERE event_time >= '2025-10-15' AND event_time < '2025-10-16'
GROUP BY window_start
ORDER BY window_start;
~~~

<!-- exercise: hourly-windows | App events per hour -->
For **15 October 2025**, count the app events in **one-hour** tumbling windows. Return `window_start` and `events`, oldest first; hours without events do not need a row.

~~~sql starter
SELECT event_time, event_name
FROM events
WHERE event_time >= '2025-10-15' AND event_time < '2025-10-16'
ORDER BY event_time;
~~~

~~~sql solution
SELECT time_bucket(INTERVAL '1 hour', event_time) AS window_start,
       COUNT(*) AS events
FROM events
WHERE event_time >= '2025-10-15' AND event_time < '2025-10-16'
GROUP BY window_start
ORDER BY window_start;
~~~

<!-- hint: `time_bucket(INTERVAL '1 hour', event_time)` gives the start of each event's hour. Group by it. -->
<!-- /exercise -->

<!-- quiz -->
1. Why are analytics usually run on a copy of the data in a warehouse, not on the application's database?
   - [x] Long analytical queries would slow the transactional system, and the two are built for different work
   - [ ] Application databases cannot run SELECT
   - [ ] Warehouses store data more safely
   > OLTP is built for many small reads and writes, OLAP for large scans.
2. In a cloud warehouse that charges by data scanned, which query is cheapest?
   - [ ] SELECT * over all history
   - [x] Three needed columns, filtered to one partitioned month
   - [ ] Any query, the price is fixed
   > Columnar storage and partitions mean you pay only for what you read.
3. What does a lakehouse table format such as Delta Lake or Iceberg add to files in a data lake?
   - [x] Transactions, updates and a reliable schema, so files behave like tables
   - [ ] Faster networks
   - [ ] Automatic dashboards
   > The files stay open and cheap, with database guarantees on top.
4. Why does a streaming aggregate need a window?
   - [ ] Streams are always short
   - [x] A stream never ends, so a count must be over a defined slice of time
   - [ ] Windows remove late events
   > Tumbling or sliding windows turn an endless stream into finite groups.
<!-- /quiz -->
