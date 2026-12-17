---
title: Joining tables
level: beginner
minutes: 35
summary: Combining tables through their keys with INNER and LEFT JOIN, table aliases and USING, joins over three or four tables, finding rows with no match, and the fan-out trap that inflates totals.
---

## Why data is split into tables

An order needs its customer's city, its store's area and its products' names. Storing all of that in every order row would repeat "Jakarta, Kemang" hundreds of times, and a store renamed in one place would be wrong in the others. So the data is split into tables that point at each other through keys, and a **join** puts the pieces back together when you ask a question.

<!-- viz: kopi-erd -->

## INNER JOIN

A join lists two tables and the condition that pairs their rows, almost always "this foreign key equals that primary key":

~~~sql run
SELECT o.order_id,
       o.ordered_at,
       s.city,
       s.area
FROM orders AS o
JOIN stores AS s ON s.store_id = o.store_id
ORDER BY o.order_id
LIMIT 5;
~~~

`o` and `s` are **table aliases**, short names for the tables; `o.order_id` means the `order_id` column of `orders`. When both tables have a column with the same name, the alias is required, otherwise the database does not know which one you mean.

`JOIN` on its own means `INNER JOIN`: only pairs that match are kept. When the key columns have the same name in both tables, `USING (store_id)` is a shorter way to write the condition.

## The four kinds of join

<!-- viz: join-types -->

In practice you will use `INNER JOIN` and `LEFT JOIN` almost exclusively:

- **INNER JOIN** when every row should have a partner, and rows without one should disappear.
- **LEFT JOIN** when every row of the first (left) table must stay, with NULLs where there is no partner.

## Joining more than two tables

Joins chain. Each `JOIN` adds one more table to the rows built so far. Revenue per city follows the keys from `orders` to `stores` and from `orders` to `order_items`:

~~~sql run
SELECT s.city,
       SUM(i.quantity * i.unit_price) AS revenue
FROM orders AS o
JOIN stores      AS s ON s.store_id = o.store_id
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed'
GROUP BY s.city
ORDER BY revenue DESC;
~~~

## Rows with no match

To find rows that have **no** partner, use a `LEFT JOIN` and keep the rows where the right side came back empty. This pattern is called an **anti-join**:

~~~sql run
-- products that were never part of a completed order
SELECT p.name
FROM products AS p
LEFT JOIN order_items AS i ON i.product_id = p.product_id
LEFT JOIN orders      AS o ON o.order_id = i.order_id AND o.status = 'completed'
GROUP BY p.name
HAVING COUNT(o.order_id) = 0;
~~~

Every product sold at least once, so the result is empty: an empty result is an answer too.

Where you put a condition matters in a `LEFT JOIN`. A condition on the right table inside `ON` decides which partners match; the same condition in `WHERE` runs after the join and throws away the rows whose right side is NULL, quietly turning the `LEFT JOIN` into an inner one.

## The fan-out trap

A join repeats a row once for every match. An order with three products becomes three rows after joining `order_items`. Anything you then count or sum **per order** is counted three times:

~~~sql run
SELECT COUNT(*)                   AS rows_after_join,
       COUNT(DISTINCT o.order_id) AS real_orders
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id;
~~~

Before trusting a total after a join, ask what the grain of the joined rows is. If you need numbers at two grains (orders and items), aggregate each at its own grain first, then join the results; the lesson on subqueries shows how.

<!-- exercise: store-revenue | Revenue per store -->
Return each store's `area`, `city` and `revenue` (the sum of quantity times unit price over its **completed** orders). Sort by `revenue`, highest first.

~~~sql starter
SELECT s.area, s.city
FROM stores AS s;
~~~

~~~sql solution
SELECT s.area,
       s.city,
       SUM(i.quantity * i.unit_price) AS revenue
FROM stores AS s
JOIN orders      AS o ON o.store_id = s.store_id
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed'
GROUP BY s.area, s.city
ORDER BY revenue DESC;
~~~

<!-- hint: Join `orders` on `store_id` and `order_items` on `order_id`, then group by the two store columns. -->
<!-- hint: Only completed orders: `WHERE o.status = 'completed'`. -->
<!-- /exercise -->

<!-- exercise: never-ordered | Customers who never ordered -->
Find the customers who have **no orders at all**. Return `customer_id` and `name`, sorted by `customer_id`.

~~~sql starter
SELECT c.customer_id, c.name
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
ORDER BY c.customer_id;
~~~

~~~sql solution
SELECT c.customer_id, c.name
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL
ORDER BY c.customer_id;
~~~

<!-- hint: An inner join drops exactly the customers you are looking for. Use `LEFT JOIN`. -->
<!-- hint: After a left join, a customer without orders has NULL in every `orders` column: `WHERE o.order_id IS NULL`. -->
<!-- /exercise -->

<!-- exercise: best-sellers | Best sellers -->
Return the five products with the highest **quantity sold** in completed orders: `name` and `quantity` (the sum of `order_items.quantity`). Sort by `quantity` from high to low, then by `name`.

~~~sql starter
SELECT p.name, i.quantity
FROM order_items AS i
JOIN products AS p ON p.product_id = i.product_id
LIMIT 5;
~~~

~~~sql solution
SELECT p.name,
       SUM(i.quantity) AS quantity
FROM order_items AS i
JOIN products AS p ON p.product_id = i.product_id
JOIN orders   AS o ON o.order_id = i.order_id
WHERE o.status = 'completed'
GROUP BY p.name
ORDER BY quantity DESC, p.name
LIMIT 5;
~~~

<!-- hint: You need three tables: `order_items` for the quantity, `products` for the name, `orders` for the status. -->
<!-- hint: Group by `p.name` and sum `i.quantity`. -->
<!-- /exercise -->

<!-- quiz -->
1. Order 1001 has three rows in `order_items`. How many rows does it give in `orders JOIN order_items`?
   - [ ] One
   - [x] Three
   - [ ] Four
   > A join produces one row per matching pair.
2. You want every store, including a new one with no orders yet. Which join?
   - [ ] `stores INNER JOIN orders`
   - [x] `stores LEFT JOIN orders`
   - [ ] `orders LEFT JOIN stores`
   > LEFT JOIN keeps every row of the left table; the new store gets NULLs for its orders.
3. In `customers c LEFT JOIN orders o ON ...`, which condition keeps only customers without orders?
   - [ ] `WHERE o.order_id = 0`
   - [x] `WHERE o.order_id IS NULL`
   - [ ] `WHERE c.customer_id IS NULL`
   > A customer with no match gets NULL in all the right-hand columns.
4. After joining orders to order_items, `COUNT(*)` gives 996 but there are 600 orders. What happened?
   - [ ] The join lost rows
   - [x] Fan-out: each order is repeated once per item
   - [ ] Some orders are counted twice by mistake in the data
   > Count orders with COUNT(DISTINCT o.order_id), or count before joining.
5. A LEFT JOIN with `WHERE o.status = 'completed'` returns no customers without orders. Why?
   - [x] The WHERE runs after the join and drops rows where o.status is NULL, which are exactly those customers
   - [ ] LEFT JOIN never keeps unmatched rows
   - [ ] status is not a column of orders
   > Put conditions on the right table in the ON clause to keep unmatched rows.
<!-- /quiz -->
