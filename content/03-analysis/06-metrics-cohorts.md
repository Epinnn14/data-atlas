---
title: Metrics, cohorts and funnels
level: intermediate
minutes: 40
summary: What makes a good metric, the core business metrics (revenue, orders, active customers, average order value, retention, conversion), defining them precisely, cohort tables that show whether customers stay, and funnels.
---

## A metric is a definition

"How many active customers do we have?" sounds simple until you ask: active means what? Ordered this month? Opened the app? Within the last 30 days or the calendar month? Including cancelled orders? Two analysts with two definitions will report two numbers, and a meeting will be spent arguing about which is right.

A good metric has:

- a **precise definition** anyone can read: "customers with at least one completed order in the calendar month";
- a **grain and a time window**: per month, per store, per channel;
- a **reason**: a decision it informs. A number nobody would act on is decoration.

Teams write these definitions down in one place (a metrics catalogue, or a semantic layer in a BI tool, covered in the dashboards lesson), so every report computes them the same way.

## The core business metrics

| Metric | Definition at Kopi Kita |
| --- | --- |
| Revenue | sum of `quantity * unit_price` over completed orders |
| Orders | number of completed orders |
| Active customers | customers with a completed order in the period |
| Average order value (AOV) | revenue / orders |
| Orders per customer | orders / active customers |
| Conversion rate | purchases / visits that could lead to one |
| Retention | share of a group of customers still buying after some time |

These multiply into each other: revenue = active customers × orders per customer × AOV. When revenue falls, the breakdown says which part moved, which is the first question in every review.

~~~sql run
WITH order_values AS (
  SELECT o.order_id,
         o.customer_id,
         date_trunc('quarter', o.ordered_at)::DATE AS quarter,
         SUM(i.quantity * i.unit_price) AS value
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY ALL
)
SELECT quarter,
       COUNT(DISTINCT customer_id)                      AS active_customers,
       ROUND(COUNT(*) / COUNT(DISTINCT customer_id), 2) AS orders_per_customer,
       ROUND(AVG(value))                                AS aov,
       SUM(value)                                       AS revenue
FROM order_values
GROUP BY quarter
ORDER BY quarter;
~~~

## Cohorts: do customers stay?

Total active customers can grow while every individual customer leaves after a month, as long as enough new ones arrive. To see loyalty you follow **cohorts**: groups of customers who started in the same period, tracked over the months after.

<!-- viz: cohort-grid -->

Building a cohort table takes three steps, each a CTE:

1. For every customer, the month of their first completed order: their cohort.
2. For every completed order, how many months after the cohort month it happened (`date_diff('month', cohort, order_month)`).
3. Count distinct customers per cohort and month number.

The result is a tidy table with one row per cohort and month; a chart or a pivot turns it into the triangle above.

## Funnels

A **funnel** counts how many people reach each step of a process, such as opening the app, viewing the menu, adding to the cart, checking out and paying. The step with the biggest drop is where improvements pay most. You built one from `events` in the Level 1 project.

Two details matter. Count **people or sessions**, not events, when one person can repeat a step. And require the steps to happen **in order** and within a time window, otherwise someone who paid last month and opened the app today looks like a conversion.

<!-- exercise: monthly-kpis | The monthly KPI table -->
Return one row per month of 2025 with:

- `month`: the first day of the month, as a DATE,
- `orders`: completed orders,
- `active_customers`: different customers with a completed order,
- `revenue`: the sum of `quantity * unit_price`,
- `aov`: revenue per order, rounded to a whole number.

Sort by `month`.

~~~sql starter
SELECT date_trunc('month', ordered_at)::DATE AS month,
       COUNT(*) AS orders
FROM orders
GROUP BY month
ORDER BY month;
~~~

~~~sql solution
WITH order_values AS (
  SELECT o.order_id,
         o.customer_id,
         date_trunc('month', o.ordered_at)::DATE AS month,
         SUM(i.quantity * i.unit_price) AS value
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.order_id, o.customer_id, month
)
SELECT month,
       COUNT(*)                    AS orders,
       COUNT(DISTINCT customer_id) AS active_customers,
       SUM(value)                  AS revenue,
       ROUND(AVG(value))           AS aov
FROM order_values
GROUP BY month
ORDER BY month;
~~~

<!-- hint: First a CTE with one row per completed order and its value; counting orders after joining items would count lines, not orders. -->
<!-- hint: AOV is the average of the order values: `ROUND(AVG(value))`. -->
<!-- /exercise -->

<!-- exercise: cohorts | A cohort table -->
Build the cohort table of completed orders in its long form: `cohort_month` (the month of a customer's first completed order, as a DATE), `month_number` (0 for that month, 1 for the next, and so on) and `customers` (how many different customers of that cohort ordered in that month). Sort by `cohort_month`, then `month_number`.

~~~sql starter
SELECT customer_id,
       MIN(date_trunc('month', ordered_at))::DATE AS cohort_month
FROM orders
WHERE status = 'completed'
GROUP BY customer_id
ORDER BY customer_id;
~~~

~~~sql solution
WITH monthly AS (
  SELECT customer_id,
         date_trunc('month', ordered_at)::DATE AS order_month
  FROM orders
  WHERE status = 'completed'
),
first AS (
  SELECT customer_id, MIN(order_month) AS cohort_month
  FROM monthly
  GROUP BY customer_id
)
SELECT f.cohort_month,
       date_diff('month', f.cohort_month, m.order_month) AS month_number,
       COUNT(DISTINCT m.customer_id) AS customers
FROM monthly AS m
JOIN first AS f ON f.customer_id = m.customer_id
GROUP BY f.cohort_month, month_number
ORDER BY f.cohort_month, month_number;
~~~

<!-- hint: Step 1 is the starter: each customer's cohort month. Put it in a CTE next to a CTE with every completed order's month. -->
<!-- hint: Join them on `customer_id`; `date_diff('month', cohort_month, order_month)` is the month number. -->
<!-- /exercise -->

<!-- quiz -->
1. Two reports show different numbers of "active customers" for the same month. What is the most likely cause?
   - [x] They use different definitions of active
   - [ ] One of the databases is broken
   - [ ] Active customers cannot be counted reliably
   > Write metric definitions down once and compute them the same way everywhere.
2. Revenue fell 10%. The number of active customers is unchanged. Where do you look next?
   - [ ] Nowhere, it is seasonal
   - [x] Orders per customer and average order value
   - [ ] The number of stores
   > Revenue = active customers × orders per customer × AOV; one of the other two moved.
3. What does a cohort table show that a monthly active customers chart hides?
   - [x] Whether customers keep buying after they start, separately for each starting month
   - [ ] Total revenue
   - [ ] Which products are popular
   > A growing total can hide customers who all leave quickly, replaced by new ones.
4. In a funnel built from app events, why count people rather than events?
   - [ ] Events cannot be counted
   - [x] One person can repeat a step many times, which would inflate that step
   - [ ] People are always fewer than events
   > A funnel asks how many people got through each step.
<!-- /quiz -->
