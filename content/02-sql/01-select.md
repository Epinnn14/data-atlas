---
title: SELECT, sorting and the order a query runs in
level: beginner
minutes: 25
summary: Choosing and computing columns, naming them with aliases, sorting with ORDER BY, LIMIT and DISTINCT, and the order in which the database really evaluates a query.
---

## A query is a question about a table

Every query in this course has the same skeleton, and most real queries do too:

```sql
SELECT   the columns you want
FROM     the table they come from
WHERE    which rows to keep
GROUP BY how to group them
HAVING   which groups to keep
ORDER BY how to sort the result
LIMIT    how many rows to return
```

Only `SELECT` is required (and `FROM` whenever you read a table); the others are added when the question needs them. This lesson covers `SELECT`, `FROM`, `ORDER BY` and `LIMIT`. Keywords are not case sensitive, but writing them in capitals and putting each clause on its own line makes queries much easier to read.

## Computing columns

A column in `SELECT` does not have to exist in the table. It can be any expression: arithmetic, a function, a fixed value. `AS` gives it a name, called an **alias**:

~~~sql run
SELECT order_id,
       product_id,
       quantity,
       unit_price,
       quantity * unit_price        AS line_total,
       quantity * unit_price * 0.11 AS vat_11_percent
FROM order_items
LIMIT 6;
~~~

Without an alias the database invents a name such as `(quantity * unit_price)`, which is hard to use later. Name every computed column.

## Sorting

Rows in a table have **no order**. The database returns them in whatever order is fastest, which can change from one run to the next. If the order matters, say so with `ORDER BY`:

~~~sql run
SELECT name, category, price
FROM products
ORDER BY price DESC, name;
~~~

`DESC` sorts from high to low; `ASC` (the default) from low to high. The second column, `name`, breaks ties: Cafe Latte and Cappuccino both cost 32 000, and without it their order would be left to chance. A query whose order matters should sort on enough columns to make the order unique.

## LIMIT and the top N

`LIMIT n` keeps the first `n` rows of the result. With `ORDER BY` it answers "top N" questions; without it, you get `n` arbitrary rows, which is only good for a quick look.

~~~sql run
SELECT order_id, ordered_at, status
FROM orders
ORDER BY ordered_at DESC
LIMIT 3;
~~~

## DISTINCT

`SELECT DISTINCT` removes duplicate rows from the result. It applies to the whole row, so `SELECT DISTINCT city, channel` keeps each different **pair**:

~~~sql run
SELECT DISTINCT city
FROM customers
ORDER BY city;
~~~

## The order a query runs in

You write `SELECT` first, but the database starts elsewhere. Conceptually it evaluates the clauses in this order:

<!-- viz: query-order -->

`FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`.

This order explains rules that otherwise seem arbitrary. `ORDER BY` can use an alias defined in `SELECT`, because it runs after it. `WHERE` cannot (in most databases), because it runs before. Keep the order in mind; the next lessons rely on it.

<!-- exercise: top-five | The five most expensive products -->
Return the **name and price** of the five most expensive products, most expensive first. When two products cost the same, sort them by name.

~~~sql starter
SELECT name, price
FROM products;
~~~

~~~sql solution
SELECT name, price
FROM products
ORDER BY price DESC, name
LIMIT 5;
~~~

<!-- hint: `ORDER BY price DESC` sorts from high to low; add `, name` to break ties. -->
<!-- hint: `LIMIT 5` goes last. -->
<!-- /exercise -->

<!-- exercise: line-totals | Value of each order line -->
For every row of `order_items`, return `order_id`, `product_id` and `line_total` (the quantity times the unit price). Sort by `line_total` from high to low, then by `order_id` and `product_id`, and keep the first 10 rows.

~~~sql starter
SELECT order_id, product_id
FROM order_items
LIMIT 10;
~~~

~~~sql solution
SELECT order_id,
       product_id,
       quantity * unit_price AS line_total
FROM order_items
ORDER BY line_total DESC, order_id, product_id
LIMIT 10;
~~~

<!-- hint: The column is an expression with an alias: `quantity * unit_price AS line_total`. -->
<!-- hint: `ORDER BY` can use the alias, because it runs after `SELECT`. -->
<!-- /exercise -->

<!-- quiz -->
1. You run `SELECT * FROM orders LIMIT 10` twice. Are you guaranteed the same ten rows?
   - [ ] Yes, tables keep their rows in insertion order
   - [x] No, without ORDER BY the order is not guaranteed
   - [ ] Yes, LIMIT always takes the oldest rows
   > A table is a set of rows with no order. Only ORDER BY fixes one.
2. In which order does the database evaluate these clauses?
   - [ ] SELECT, FROM, WHERE, ORDER BY
   - [x] FROM, WHERE, SELECT, ORDER BY
   - [ ] FROM, SELECT, WHERE, ORDER BY
   > It starts from the table, filters rows, computes the output columns, then sorts.
3. Why can `ORDER BY line_total` use an alias defined in SELECT?
   - [x] ORDER BY is evaluated after SELECT, so the alias already exists
   - [ ] Aliases can be used anywhere in a query
   - [ ] Because line_total is a column of the table
   > The same alias in WHERE would fail in most databases, because WHERE runs before SELECT.
4. What does `SELECT DISTINCT city, channel FROM customers` return?
   - [ ] Each different city, and each different channel, as separate lists
   - [x] Each different combination of city and channel, once
   - [ ] The number of different cities
   > DISTINCT works on whole rows of the result.
5. Two products have the same price. What makes the top-5 list reproducible?
   - [ ] Adding LIMIT
   - [x] A second ORDER BY column that breaks the tie, such as the name
   - [ ] Using DISTINCT
   > When values tie, the database may return them in either order unless you add a tie-breaker.
<!-- /quiz -->
