---
title: Enterprise systems: ERP, CRM and SCM
level: intermediate
minutes: 35
summary: Why organisations move from separate applications to integrated enterprise systems, what ERP, CRM and SCM systems do, master data and why it must be shared, and segmenting customers the way a CRM does.
---

## From islands to one system

A growing business collects applications: a till, an accounting package, a stock spreadsheet, a mailing list, the delivery app's portal. Each holds its own copy of products, prices and customers, and someone retypes data between them. The copies drift apart, month-end takes a week, and nobody can answer "how profitable is this product?" because cost, stock and sales live in different places.

<!-- viz: integration -->

**Enterprise systems** integrate these processes on shared data. The three families you will meet everywhere:

- **ERP** (enterprise resource planning): finance and accounting, purchasing, inventory, production, HR and payroll, on one database. SAP, Oracle, Microsoft Dynamics, Odoo, and in Indonesia also local products such as Accurate.
- **CRM** (customer relationship management): everything about customers: contacts, purchases, campaigns, loyalty, service tickets. Salesforce, HubSpot, Zoho.
- **SCM** (supply chain management): suppliers, purchasing, logistics and delivery, forecasting demand.

The boundaries overlap, and many products cover several. What they share is the idea: one process, one set of data, across departments.

## Master data

The entities shared by every process (customers, products, stores, suppliers, employees) are **master data**. When the till, the app and the CRM each keep their own customer list, the same person becomes three customers, and every report counts them differently. **Master data management** (MDM) gives each entity one trusted record, one owner and one key used everywhere. It is less visible than a new app and often more valuable.

## Buying and implementing

Enterprise systems are rarely built; they are bought and configured. That brings its own decisions:

- **Fit and gap**: which processes the package supports as it is, and where the organisation must either change its process or customise the software. Customising is expensive to maintain; changing processes is hard for people. Most projects do both.
- **Cloud or on-premise**: software as a service is faster to start and updated by the vendor; on-premise gives more control.
- **Total cost of ownership**: licences are a fraction of the cost, next to implementation, data migration, training and years of support.

## What a CRM does with the data

A CRM turns order history into segments that marketing can act on. A classic method is **RFM**: how **recently** a customer bought, how **frequently**, and how much **money** they spent.

~~~sql run
WITH rfm AS (
  SELECT o.customer_id,
         date_diff('day', MAX(o.ordered_at)::DATE, DATE '2025-12-31') AS recency_days,
         COUNT(DISTINCT o.order_id)     AS frequency,
         SUM(i.quantity * i.unit_price) AS monetary
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
)
SELECT *
FROM rfm
ORDER BY monetary DESC
LIMIT 8;
~~~

Rules on those three numbers sort customers into groups with a clear action: thank the champions, win back the ones at risk before they are gone.

<!-- exercise: rfm-segments | RFM segments -->
Using recency (days from the last completed order to 2025-12-31), frequency (completed orders) and monetary value, put each customer with a completed order into one segment, checking the rules in this order:

- `'champion'`: recency at most 30 days **and** at least 6 orders,
- `'active'`: recency at most 30 days,
- `'cooling'`: recency at most 90 days,
- `'at risk'`: everyone else.

Return `segment`, `customers` and `avg_spend` (the average monetary value, rounded to a whole number), sorted by `customers` from most to fewest, then by `segment`.

~~~sql starter
WITH rfm AS (
  SELECT o.customer_id,
         date_diff('day', MAX(o.ordered_at)::DATE, DATE '2025-12-31') AS recency_days,
         COUNT(DISTINCT o.order_id)     AS frequency,
         SUM(i.quantity * i.unit_price) AS monetary
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
)
SELECT COUNT(*) AS customers
FROM rfm;
~~~

~~~sql solution
WITH rfm AS (
  SELECT o.customer_id,
         date_diff('day', MAX(o.ordered_at)::DATE, DATE '2025-12-31') AS recency_days,
         COUNT(DISTINCT o.order_id)     AS frequency,
         SUM(i.quantity * i.unit_price) AS monetary
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
),
segmented AS (
  SELECT *,
         CASE
           WHEN recency_days <= 30 AND frequency >= 6 THEN 'champion'
           WHEN recency_days <= 30 THEN 'active'
           WHEN recency_days <= 90 THEN 'cooling'
           ELSE 'at risk'
         END AS segment
  FROM rfm
)
SELECT segment,
       COUNT(*) AS customers,
       ROUND(AVG(monetary)) AS avg_spend
FROM segmented
GROUP BY segment
ORDER BY customers DESC, segment;
~~~

<!-- hint: Add the segment with a `CASE` in a second CTE; the order of the `WHEN`s is the order of the rules. -->
<!-- hint: Then group by the segment. -->
<!-- /exercise -->

<!-- quiz -->
1. The till, the app and the mailing list each hold their own customer list. What is the typical result?
   - [x] The same person counted as several customers, and reports that disagree
   - [ ] Faster reports
   - [ ] Better data quality, because there are backups
   > Shared master data with one key per customer solves this.
2. Which system family handles purchasing, inventory and accounting?
   - [x] ERP
   - [ ] CRM
   - [ ] BI
   > ERP integrates the resource-side processes on one database.
3. A package does not support how the company approves purchases. What are the two options?
   - [ ] Buy a second package or stop approving purchases
   - [x] Change the process to fit the software, or customise the software, each with its own cost
   - [ ] Nothing can be done
   > Fit-gap analysis decides, process by process.
4. What do the letters RFM stand for?
   - [ ] Revenue, forecast, margin
   - [x] Recency, frequency, monetary value
   - [ ] Region, format, market
   > Three simple numbers per customer that predict who will buy again.
<!-- /quiz -->
