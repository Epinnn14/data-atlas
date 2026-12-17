---
title: Tables, types and tidy data
level: beginner
minutes: 25
summary: Rows, columns and the grain of a table, data types and why they matter, keys that identify rows, and the tidy shape that makes data easy to analyse.
---

## Rows, columns and the grain

Almost all business data lives in **tables**: rows and columns, like a spreadsheet with stricter rules. Every column has one name and one type, and every row describes one thing.

What that one thing is, is called the **grain** of the table, and it is the first question to ask about any table you meet:

- `orders`: one row per order.
- `order_items`: one row per product **within** an order. An order with a latte and a croissant has two rows here.
- `events`: one row per tap in the app.

Getting the grain wrong is the most common cause of wrong numbers. If you count rows of `order_items` thinking you are counting orders, a busy morning looks bigger than it was.

`COUNT(*)` counts rows and `COUNT(DISTINCT column)` counts different values. Together they check a grain:

~~~sql run
SELECT COUNT(*)                 AS item_rows,
       COUNT(DISTINCT order_id) AS different_orders
FROM order_items;
~~~

There are more item rows than orders, so `order_items` is finer than `orders`: some orders have several products.

## Data types

Each column has a **type**, which decides what the values can be and what you can do with them:

| Type | Holds | Example | You can |
| --- | --- | --- | --- |
| `INTEGER`, `BIGINT` | whole numbers | `3`, `35000` | add, average, compare |
| `DECIMAL(p, s)`, `DOUBLE` | numbers with a fraction | `4.5`, `0.15` | the same; `DECIMAL` is exact, for money |
| `VARCHAR` | text | `'Bandung'` | compare, search, cut into pieces |
| `DATE` | a calendar day | `2025-03-14` | add days, take the month or weekday |
| `TIMESTAMP` | a day and a time | `2025-03-14 08:15:00` | the same, plus hours and minutes |
| `BOOLEAN` | true or false | `true` | filter |

The type is not a detail. A date stored as text such as `'14/03/2025'` sorts as text, so `'02/04/2025'` comes before `'14/03/2025'` even though April is later. Numbers stored as text add up to nothing. Much of data cleaning is getting every column into the right type.

`DESCRIBE` lists a table's columns and their types:

~~~sql run
DESCRIBE orders;
~~~

Rupiah amounts in Kopi Kita are whole numbers, so they are `INTEGER`. A currency with cents would use `DECIMAL(12, 2)`, never a floating point type: `0.1 + 0.2` is not exactly `0.3` in floating point, and money must add up exactly.

## Keys

A **primary key** is a column (or a set of columns) whose value is different in every row, so it names one row exactly: `customer_id` in `customers`, `order_id` in `orders`. For `order_items` it is the pair `(order_id, product_id)`.

A **foreign key** is a column that holds another table's primary key, to say "this row belongs to that one": `orders.customer_id` points to a row of `customers`. Keys are how tables are joined together, which is a whole lesson later on.

The database enforces both: it refuses a second order with the same `order_id`, and an order for a customer who does not exist.

## Tidy data

The same numbers can be laid out in many shapes. For analysis, one shape works best, and it has a name: **tidy data**.

1. Each **variable** is a column.
2. Each **observation** is a row.
3. Each kind of observation is a table.

<!-- viz: tidy-data -->

Spreadsheets made for people are often wide: one column per month, totals in the last row, a merged header. They read well and compute badly. Before analysing such a sheet you reshape it into the tidy form; SQL and pandas both expect it.

## Files that carry tables

Tables travel between systems as files. The ones you will meet most:

- **CSV**: plain text, one line per row, values separated by commas. Every tool reads it, but it has no types, so dates and numbers must be guessed on the way in. Kopi Kita's data reaches DuckDB as CSV files.
- **JSON**: text with nested objects and lists, common for data from web APIs and apps. Flexible, but needs flattening into rows and columns.
- **Parquet**: a binary, column-by-column format with types and compression. Much smaller and faster for analysis; the usual format in data lakes.
- **Excel**: what business users send. Useful, but watch for merged cells, totals rows and dates that are really text.

<!-- exercise: grain | Check the grain of order_items -->
Write one query on `order_items` that returns two columns:

- `item_rows`: the number of rows in the table,
- `orders`: the number of **different** `order_id` values.

~~~sql starter
SELECT COUNT(*) AS item_rows
FROM order_items;
~~~

~~~sql solution
SELECT COUNT(*)                 AS item_rows,
       COUNT(DISTINCT order_id) AS orders
FROM order_items;
~~~

<!-- hint: Add a second column after a comma: `COUNT(DISTINCT order_id) AS orders`. -->
<!-- /exercise -->

<!-- quiz -->
1. A table has one row for every product in every order. What is its grain?
   - [ ] One row per order
   - [x] One row per product within an order
   - [ ] One row per product
   > An order with three products has three rows, so the grain is order and product together.
2. Signup dates are stored as text like `'14/03/2025'`. What goes wrong when you sort them?
   - [x] They sort by the characters, so the day comes first and the order is not the order of the calendar
   - [ ] Nothing, text sorts like dates
   - [ ] The database refuses to sort text
   > Text sorts character by character. Store dates as DATE, or as ISO text (2025-03-14), which happens to sort correctly.
3. Which column could be the primary key of `customers`?
   - [x] `customer_id`
   - [ ] `city`
   - [ ] `signup_date`
   > A primary key must be different in every row; many customers share a city or a signup day.
4. Which layout is tidy?
   - [ ] One row per store with a column for each month's sales
   - [x] One row per store and month, with columns store, month and sales
   - [ ] One row per month with a column per store
   > In tidy data each variable (store, month, sales) is a column and each observation is a row.
5. Why should money be stored as `DECIMAL` or whole numbers rather than `DOUBLE`?
   - [ ] DOUBLE cannot hold large amounts
   - [x] Floating point cannot represent most decimal fractions exactly, so sums drift
   - [ ] DECIMAL uses less space
   > 0.1 + 0.2 is 0.30000000000000004 in floating point. Money has to add up exactly.
<!-- /quiz -->
