---
title: Mini project: a privacy-safe data export
level: intermediate
minutes: 45
summary: Level 4 put together. A partner bank wants customer data for a joint promotion. Decide what can leave, build an aggregated export that hides small groups, measure what was suppressed, and give the internal analyst a pseudonymised table instead of names.
---

## The brief

A bank wants to run a promotion with Kopi Kita and asks for "the customer list with spending". The owners ask you what can be shared. The governance answer is clear from Level 4:

- Names, phone numbers and customer ids are personal data. Sharing them with another company needs a lawful basis and purpose that the original collection did not cover; for planning a promotion, the bank does not need them.
- Aggregates by city and signup year are enough for planning, as long as no group is so small that it points to individuals.
- Inside Kopi Kita, an analyst working on the promotion can use pseudonymised data, protected like any personal data.

Each step is one query.

<!-- exercise: export | Step 1: the aggregated export -->
Build the export: per customer `city` and `signup_year` (the year of `signup_date`), the number of `customers`, their completed `orders` and the `revenue` of those orders. Customers without completed orders count, with 0 orders and 0 revenue. Leave out every group with **fewer than 5 customers**. Sort by `city`, then `signup_year`.

~~~sql starter
SELECT c.city, year(c.signup_date) AS signup_year, COUNT(*) AS customers
FROM customers AS c
GROUP BY c.city, signup_year
ORDER BY c.city, signup_year;
~~~

~~~sql solution
WITH per_customer AS (
  SELECT c.customer_id,
         c.city,
         year(c.signup_date) AS signup_year,
         COUNT(DISTINCT o.order_id) AS orders,
         COALESCE(SUM(i.quantity * i.unit_price), 0) AS revenue
  FROM customers AS c
  LEFT JOIN orders AS o ON o.customer_id = c.customer_id AND o.status = 'completed'
  LEFT JOIN order_items AS i ON i.order_id = o.order_id
  GROUP BY c.customer_id, c.city, signup_year
)
SELECT city,
       signup_year,
       COUNT(*)     AS customers,
       SUM(orders)  AS orders,
       SUM(revenue) AS revenue
FROM per_customer
GROUP BY city, signup_year
HAVING COUNT(*) >= 5
ORDER BY city, signup_year;
~~~

<!-- hint: First one row per customer with their orders and revenue (LEFT JOINs keep customers without orders; the status condition goes in the ON). -->
<!-- hint: Then group by city and year, and drop small groups with `HAVING COUNT(*) >= 5`. -->
<!-- /exercise -->

<!-- exercise: suppressed | Step 2: what was left out -->
The owners must know what the export hides. Return one row with `suppressed_groups` (city and signup year groups with fewer than 5 customers) and `suppressed_customers` (how many customers are in them).

~~~sql starter
SELECT city, year(signup_date) AS signup_year, COUNT(*) AS customers
FROM customers
GROUP BY city, signup_year
ORDER BY customers;
~~~

~~~sql solution
WITH grouped AS (
  SELECT city, year(signup_date) AS signup_year, COUNT(*) AS customers
  FROM customers
  GROUP BY city, signup_year
)
SELECT COUNT(*)       AS suppressed_groups,
       SUM(customers) AS suppressed_customers
FROM grouped
WHERE customers < 5;
~~~

<!-- hint: Put the starter in a CTE and keep the groups under 5. -->
<!-- /exercise -->

Two groups with four customers in total are withheld: customers in Yogyakarta and Medan who signed up in 2024 (Medan's store only opened in June 2025).

<!-- exercise: pseudonymised | Step 3: a pseudonymised table for the analyst -->
Give the internal analyst one row per customer **without names**: `customer_code` (the first 12 characters of `sha256('kopi-2025-' || customer_id)`), `city`, `signup_month` (`strftime(signup_date, '%Y-%m')`) and `completed_orders`. Sort by `customer_code`.

~~~sql starter
SELECT c.customer_id, c.name, c.city, COUNT(o.order_id) AS completed_orders
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.customer_id AND o.status = 'completed'
GROUP BY c.customer_id, c.name, c.city;
~~~

~~~sql solution
SELECT left(sha256('kopi-2025-' || c.customer_id), 12) AS customer_code,
       c.city,
       strftime(c.signup_date, '%Y-%m') AS signup_month,
       COUNT(o.order_id) AS completed_orders
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.customer_id AND o.status = 'completed'
GROUP BY customer_code, c.city, signup_month
ORDER BY customer_code;
~~~

<!-- hint: Replace `customer_id` and `name` with the code; keep the LEFT JOIN so customers without orders stay. -->
<!-- /exercise -->

The text `'kopi-2025-'` is a **salt**: without it, anyone could compute the hash of every possible id and reverse the codes. In a real system the salt is a secret kept apart from the data, and the table is still treated as personal data.

<!-- quiz -->
1. Why is the export aggregated instead of a customer list without names?
   - [x] The bank's purpose, planning a promotion, does not need individual rows, and aggregates are far less risky
   - [ ] Customer lists are too large to send
   - [ ] Aggregates are always anonymous
   > Minimisation: share the least that serves the purpose.
2. Why does the pseudonym use a salt?
   - [ ] To make the codes shorter
   - [x] Without a secret salt, the hash of every id could be computed and the codes reversed
   - [ ] Hash functions require it
   > A pseudonym is only as strong as the secret behind it.
<!-- /quiz -->
