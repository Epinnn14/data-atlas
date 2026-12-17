---
title: Mini project: Kopi Kita's year in review
level: intermediate
minutes: 45
summary: Level 1 put together. The owners want four numbers for their 2025 review: the headline figures, how loyal customers are, where the app funnel leaks, and how the stores rank. Each answer is one query.
---

## The brief

The owners of Kopi Kita are preparing their review of 2025 and have sent you four questions. Each one is answered by a single query on the tables you know, and each one uses a different part of Level 1: aggregates, two-step aggregation with a CTE, ordering by a business rule, and window functions.

Revenue always means the sum of `quantity * unit_price` over **completed** orders.

<!-- exercise: headline | Step 1: the headline numbers -->
Return one row with:

- `orders`: the number of completed orders,
- `customers`: how many different customers placed them,
- `revenue`: the total revenue,
- `avg_order_value`: the average value of a completed order, rounded to a whole number.

Careful with the average: it must be the average **order**, not the average order line. Compute each order's value first.

~~~sql starter
SELECT COUNT(*) AS orders
FROM orders
WHERE status = 'completed';
~~~

~~~sql solution
WITH order_values AS (
  SELECT o.order_id,
         o.customer_id,
         SUM(i.quantity * i.unit_price) AS value
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.order_id, o.customer_id
)
SELECT COUNT(*)                    AS orders,
       COUNT(DISTINCT customer_id) AS customers,
       SUM(value)                  AS revenue,
       ROUND(AVG(value))           AS avg_order_value
FROM order_values;
~~~

<!-- hint: A CTE with one row per completed order and its value (grouped by `order_id` and `customer_id`) brings the data to the right grain. -->
<!-- hint: Then four aggregates over that CTE answer everything. -->
<!-- /exercise -->

<!-- exercise: loyalty | Step 2: do customers come back? -->
A **repeat customer** has two or more completed orders. Return one row with `repeat_customers`, `customers` (everyone with at least one completed order) and `repeat_pct`, the share of repeat customers in percent, rounded to one decimal.

~~~sql starter
SELECT customer_id, COUNT(*) AS completed_orders
FROM orders
WHERE status = 'completed'
GROUP BY customer_id;
~~~

~~~sql solution
WITH per_customer AS (
  SELECT customer_id, COUNT(*) AS completed_orders
  FROM orders
  WHERE status = 'completed'
  GROUP BY customer_id
)
SELECT COUNT(*) FILTER (WHERE completed_orders >= 2) AS repeat_customers,
       COUNT(*) AS customers,
       ROUND(100.0 * COUNT(*) FILTER (WHERE completed_orders >= 2) / COUNT(*), 1) AS repeat_pct
FROM per_customer;
~~~

<!-- hint: Put the starter in a CTE, then count over it. -->
<!-- hint: `COUNT(*) FILTER (WHERE completed_orders >= 2)` counts the repeat customers; multiply by `100.0` before dividing. -->
<!-- /exercise -->

<!-- exercise: funnel | Step 3: where does the app lose people? -->
The `events` table records each step a customer takes in the app: `app_open`, `view_menu`, `add_to_cart`, `checkout`, `purchase`. Return one row per step with `step`, `events` (how many events of that step) and `pct_of_previous`, the events as a percentage of the step before, rounded to one decimal (NULL for the first step). The rows must be in funnel order, not alphabetical order.

~~~sql starter
SELECT event_name AS step,
       COUNT(*) AS events
FROM events
GROUP BY event_name
ORDER BY step;
~~~

~~~sql solution
WITH steps AS (
  SELECT event_name AS step,
         CASE event_name
           WHEN 'app_open'    THEN 1
           WHEN 'view_menu'   THEN 2
           WHEN 'add_to_cart' THEN 3
           WHEN 'checkout'    THEN 4
           WHEN 'purchase'    THEN 5
         END AS position,
         COUNT(*) AS events
  FROM events
  GROUP BY event_name
)
SELECT step,
       events,
       ROUND(100.0 * events / LAG(events) OVER (ORDER BY position), 1) AS pct_of_previous
FROM steps
ORDER BY position;
~~~

<!-- hint: Give each step its position with a `CASE` (app_open is 1, purchase is 5) and sort by it. -->
<!-- hint: `LAG(events) OVER (ORDER BY position)` is the previous step's count. -->
<!-- /exercise -->

The biggest drop is the step where most people leave: that is where the app team should look first.

<!-- exercise: league | Step 4: the store league table -->
Return one row per store with `area`, `revenue`, `rank` (1 for the highest revenue, using `RANK()`) and `share_pct`, the store's share of total revenue in percent, rounded to one decimal. Sort by `rank`.

~~~sql starter
SELECT s.area
FROM stores AS s
ORDER BY s.area;
~~~

~~~sql solution
WITH store_revenue AS (
  SELECT s.area,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM stores AS s
  JOIN orders      AS o ON o.store_id = s.store_id
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY s.area
)
SELECT area,
       revenue,
       RANK() OVER (ORDER BY revenue DESC) AS rank,
       ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS share_pct
FROM store_revenue
ORDER BY rank;
~~~

<!-- hint: First a CTE with each store's revenue. -->
<!-- hint: `SUM(revenue) OVER ()` is the total of all stores, next to every row. -->
<!-- /exercise -->

<!-- quiz -->
1. Why is the average order value computed from a CTE with one row per order?
   - [x] Averaging order lines would give the average line value, which is smaller than the average order
   - [ ] AVG does not work after a join
   - [ ] To remove cancelled orders
   > The grain of an average decides what it means. Bring the data to one row per order first.
2. Which step of a funnel deserves attention first?
   - [ ] The first step, because it has the most events
   - [x] The step with the lowest percentage of the step before, where the most people drop out
   - [ ] The last step, because it is the purchase
   > The weakest link in the chain costs the most customers.
<!-- /quiz -->
