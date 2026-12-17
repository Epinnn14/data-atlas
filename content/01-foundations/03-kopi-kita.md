---
title: Meet Kopi Kita, the sample data
level: beginner
minutes: 20
summary: A tour of the seven tables every lesson uses, how they connect through keys, and how to get to know an unfamiliar table quickly with DESCRIBE, SUMMARIZE and a few looks at its rows.
---

## The business

Kopi Kita sells coffee, tea, food and bags of beans in six stores: two in Jakarta, and one each in Bandung, Surabaya, Yogyakarta and Medan. Customers order at the counter or in the app, and pay with QRIS, an e-wallet, a card or cash. The data covers the year 2025.

Throughout the course you will answer the questions its owners ask: which stores and products earn the most, who comes back, how the app funnel leaks, and whether the data can be trusted.

## The tables

<!-- viz: kopi-erd -->

| Table | Grain | Rows |
| --- | --- | --- |
| `stores` | one coffee shop | 6 |
| `customers` | one registered customer | 120 |
| `products` | one item on the menu | 14 |
| `orders` | one order | 600 |
| `order_items` | one product within an order | about 1 000 |
| `events` | one action in the app | about 2 000 |
| `raw_customers` | one line of a messy export, before cleaning | 42 |

The arrows in the diagram are the foreign keys. To know which city an order was placed in, you follow `orders.store_id` to `stores`; to know what was in it, you follow `order_id` to `order_items` and from there `product_id` to `products`.

Two details are worth knowing now:

- `products.price` is today's price. The price actually paid is in `order_items.unit_price`. When prices change, only the second one tells the truth about past sales.
- `orders.status` is `completed`, `cancelled` or `refunded`. Revenue counts completed orders only.

## Getting to know a table

When you meet a new table, three quick looks tell you most of what you need.

**Its columns and types**, with `DESCRIBE`:

~~~sql run
DESCRIBE customers;
~~~

**A few rows**, to see what the values look like:

~~~sql run
SELECT *
FROM customers
LIMIT 8;
~~~

**A profile of every column**, with DuckDB's `SUMMARIZE`: the smallest and largest value, roughly how many different values, the average for numbers, and the share of missing values (`null_percentage`).

~~~sql run
SUMMARIZE customers;
~~~

The profile already raises a question: `channel` has missing values. Missing data is normal; what matters is knowing where it is before you report a number. You will meet `NULL`, the database's word for "unknown", properly in the SQL lessons.

## Choosing columns

`SELECT *` is good for looking. For an answer, name the columns you need, in the order you want them, separated by commas:

~~~sql run
SELECT name, city, signup_date
FROM customers
LIMIT 5;
~~~

Naming columns makes the result easier to read, keeps working when someone adds a column to the table, and on large tables is much faster, because column-oriented databases such as DuckDB then read only those columns.

<!-- exercise: menu | The menu -->
Show the **name, category and price** of every product, in that column order.

~~~sql starter
SELECT *
FROM products;
~~~

~~~sql solution
SELECT name, category, price
FROM products;
~~~

<!-- hint: Replace `*` with the three column names, separated by commas. -->
<!-- /exercise -->

<!-- quiz -->
1. To find out which city an order was placed in, which tables do you need?
   - [ ] `orders` and `customers`
   - [x] `orders` and `stores`
   - [ ] `orders` and `products`
   > The store of an order is `orders.store_id`, and the city is a column of `stores`. The customer's city can differ from the store's.
2. Why is revenue computed from `order_items.unit_price` rather than `products.price`?
   - [x] `unit_price` is what was paid at the time; `price` is today's price and may have changed since
   - [ ] `products.price` is text
   - [ ] They are always the same, either works
   > History must use the value recorded when it happened.
3. What does `SUMMARIZE customers` give you that `DESCRIBE customers` does not?
   - [ ] The column types
   - [x] Statistics about the values, such as minimum, maximum and the share of missing values
   - [ ] The primary key
   > DESCRIBE shows the structure; SUMMARIZE profiles the data in it.
4. Why name columns instead of using `SELECT *` in a finished query?
   - [ ] `SELECT *` is not valid SQL
   - [x] The result is clearer, it survives new columns in the table, and the database reads less data
   - [ ] Named columns are sorted automatically
   > SELECT * is fine for exploring, but answers should say exactly what they contain.
<!-- /quiz -->
