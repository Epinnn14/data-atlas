---
title: Dates, text and cleaning messy values
level: intermediate
minutes: 35
summary: Taking dates apart and rounding them into periods, date arithmetic, the text functions used for cleaning, CAST and TRY_CAST, COALESCE and NULLIF, and cleaning a messy export step by step.
---

## Taking a timestamp apart

Time is in almost every business question: per day, per week, per hour of the day, by weekday. DuckDB has functions to pull out each part of a `DATE` or `TIMESTAMP`:

~~~sql run
SELECT ordered_at,
       ordered_at::DATE         AS day,
       year(ordered_at)         AS year,
       month(ordered_at)        AS month,
       hour(ordered_at)         AS hour,
       isodow(ordered_at)       AS weekday_number,
       dayname(ordered_at)      AS weekday,
       strftime(ordered_at, '%d %b %Y') AS pretty
FROM orders
LIMIT 4;
~~~

`isodow` numbers the days from Monday (1) to Sunday (7), which is what you sort by when the weekday names must appear in calendar order rather than alphabetical order. `::DATE` keeps only the day; `x::TYPE` is DuckDB's short form of `CAST(x AS TYPE)`.

## Rounding into periods

For "per week" or "per month", round each timestamp down to the start of its period with `date_trunc`, then group by the result:

<!-- viz: date-trunc -->

~~~sql run
SELECT date_trunc('week', ordered_at)::DATE AS week_start,
       COUNT(*) AS orders
FROM orders
WHERE ordered_at >= '2025-11-01' AND ordered_at < '2025-12-01'
GROUP BY week_start
ORDER BY week_start;
~~~

A truncated date is better than separate year and month numbers: it sorts correctly, it is one column, and charts read it as time.

## Date arithmetic

Add or subtract an `INTERVAL`, measure the distance between two dates with `date_diff`:

~~~sql run
SELECT c.name,
       c.signup_date,
       MIN(o.ordered_at)::DATE AS first_order,
       date_diff('day', c.signup_date, MIN(o.ordered_at)::DATE) AS days_to_first_order,
       c.signup_date + INTERVAL 30 DAY AS trial_ends
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
GROUP BY c.name, c.signup_date
ORDER BY days_to_first_order DESC, c.name
LIMIT 5;
~~~

## Text functions

Most cleaning happens with a handful of text functions:

| Function | Does | Example result |
| --- | --- | --- |
| `trim(s)` | removes spaces at both ends | `' Jakarta '` → `'Jakarta'` |
| `lower(s)`, `upper(s)` | changes case | `'SURABAYA'` → `'surabaya'` |
| `replace(s, a, b)` | replaces every `a` by `b` | `'+62812'` → `'0812'` |
| `left(s, n)`, `substr(s, i, n)` | cuts out a piece | `left('Bandung', 3)` → `'Ban'` |
| `length(s)` | counts characters | `7` |
| `split_part(s, sep, n)` | the n-th piece between separators | `split_part('Ana Pratama', ' ', 1)` → `'Ana'` |
| `s1 \|\| s2` | joins texts | `'Kopi' \|\| ' Kita'` |
| `regexp_matches(s, p)` | tests a pattern | `regexp_matches('0812', '^[0-9]+$')` |

## Types that fail, and values that are missing

`CAST('abc' AS INTEGER)` stops the whole query with an error. In messy data use `TRY_CAST`, which gives NULL for values it cannot convert, so you can find and count them. For dates in a known format there is `strptime(text, format)` and its forgiving twin `TRY_STRPTIME`.

Two functions handle missing values:

- `COALESCE(a, b, c)` returns the first argument that is not NULL: `COALESCE(channel, 'unknown')`.
- `NULLIF(a, b)` returns NULL when `a = b`, otherwise `a`. It turns placeholders into real missing values, as in `NULLIF(phone, '-')`, and avoids division by zero: `x / NULLIF(y, 0)`.

## Cleaning an export, step by step

`raw_customers` is a customer export as it arrived from an old system: every column is text, cities are spelled five ways, dates come in two formats, phones use `-` for "none", and some rows appear twice. Look first:

~~~sql run
SELECT city, COUNT(*) AS rows
FROM raw_customers
GROUP BY city
ORDER BY rows DESC, city;
~~~

Then build the cleaning one column at a time, in a CTE, and check each step:

~~~sql run
WITH clean AS (
  SELECT DISTINCT
         TRY_CAST(customer_id AS INTEGER) AS customer_id,
         trim(name) AS name,
         CASE
           WHEN lower(trim(city)) = 'jkt' THEN 'Jakarta'
           ELSE upper(left(trim(city), 1)) || lower(substr(trim(city), 2))
         END AS city,
         COALESCE(TRY_STRPTIME(signup_date, '%Y-%m-%d'),
                  TRY_STRPTIME(signup_date, '%d/%m/%Y'))::DATE AS signup_date,
         CASE
           WHEN NULLIF(phone, '-') IS NULL THEN NULL
           WHEN phone LIKE '+62%' THEN '0' || substr(phone, 4)
           ELSE phone
         END AS phone
  FROM raw_customers
)
SELECT *
FROM clean
ORDER BY customer_id
LIMIT 10;
~~~

Each line encodes a decision: `jkt` means Jakarta, a date with slashes is day/month/year, `-` means no phone, `+62` becomes a leading `0`. Decisions like these should be written down where others can find them, because they change the numbers. In the data engineering part of the course, steps like this become a tested pipeline instead of a one-off query.

<!-- exercise: weekdays | Orders by day of the week -->
Count the **completed** orders per day of the week. Return `day_number` (1 for Monday to 7 for Sunday), `weekday` (the day's name) and `orders`, in calendar order.

~~~sql starter
SELECT dayname(ordered_at) AS weekday,
       COUNT(*) AS orders
FROM orders
GROUP BY weekday
ORDER BY weekday;
~~~

~~~sql solution
SELECT isodow(ordered_at)  AS day_number,
       dayname(ordered_at) AS weekday,
       COUNT(*) AS orders
FROM orders
WHERE status = 'completed'
GROUP BY day_number, weekday
ORDER BY day_number;
~~~

<!-- hint: Sorting by the name puts Friday first. Add `isodow(ordered_at) AS day_number` and sort by it. -->
<!-- hint: Both day columns go in `GROUP BY`, and only completed orders count. -->
<!-- /exercise -->

<!-- exercise: clean-cities | Clean the cities -->
In `raw_customers`, clean the `city` column: remove spaces at the ends, write it with a capital first letter and the rest small (`'SURABAYA'` → `'Surabaya'`), and turn `jkt` into `Jakarta`. Then count the **different customers** (by `customer_id`) per clean city. Return `city` and `customers`, sorted by `city`.

~~~sql starter
SELECT city, COUNT(*) AS customers
FROM raw_customers
GROUP BY city
ORDER BY city;
~~~

~~~sql solution
WITH clean AS (
  SELECT customer_id,
         CASE
           WHEN lower(trim(city)) = 'jkt' THEN 'Jakarta'
           ELSE upper(left(trim(city), 1)) || lower(substr(trim(city), 2))
         END AS city
  FROM raw_customers
)
SELECT city,
       COUNT(DISTINCT customer_id) AS customers
FROM clean
GROUP BY city
ORDER BY city;
~~~

<!-- hint: Capital first letter: `upper(left(trim(city), 1)) || lower(substr(trim(city), 2))`. -->
<!-- hint: Two rows are duplicates of others, so count `DISTINCT customer_id`, not rows. -->
<!-- /exercise -->

<!-- exercise: parse-dates | Rescue the signup dates -->
`raw_customers.signup_date` holds dates as `2025-03-14`, as `14/03/2025`, or nothing. Parse both formats into a date, then return one row with:

- `rows`: the number of rows,
- `with_date`: how many have a date after parsing,
- `earliest`: the earliest date, as a `DATE`.

~~~sql starter
SELECT COUNT(*) AS rows,
       COUNT(signup_date) AS with_date,
       MIN(signup_date) AS earliest
FROM raw_customers;
~~~

~~~sql solution
WITH parsed AS (
  SELECT COALESCE(TRY_STRPTIME(signup_date, '%Y-%m-%d'),
                  TRY_STRPTIME(signup_date, '%d/%m/%Y'))::DATE AS signup
  FROM raw_customers
)
SELECT COUNT(*)      AS rows,
       COUNT(signup) AS with_date,
       MIN(signup)   AS earliest
FROM parsed;
~~~

<!-- hint: The starter's minimum is wrong because the dates are still text, which sorts '03/04/2025' before '2024-...'. -->
<!-- hint: `COALESCE(TRY_STRPTIME(signup_date, '%Y-%m-%d'), TRY_STRPTIME(signup_date, '%d/%m/%Y'))::DATE` tries one format, then the other. -->
<!-- /exercise -->

<!-- quiz -->
1. Why group by `date_trunc('month', ordered_at)` rather than by `month(ordered_at)`?
   - [x] The truncated date keeps the year, sorts in time order and charts as time; month() mixes the Januaries of different years
   - [ ] month() does not exist
   - [ ] date_trunc is faster
   > month() returns 1 to 12, so data over several years would be added together.
2. What does `TRY_CAST('12a' AS INTEGER)` return?
   - [ ] An error
   - [ ] 12
   - [x] NULL
   > TRY_CAST returns NULL instead of failing, so bad values can be found and counted.
3. What does `COALESCE(channel, 'unknown')` do?
   - [x] Returns the channel, or 'unknown' when the channel is NULL
   - [ ] Replaces every channel by 'unknown'
   - [ ] Removes rows with NULL
   > COALESCE returns its first non-NULL argument.
4. Why is `x / NULLIF(y, 0)` used?
   - [ ] To round the result
   - [x] When y is 0, NULLIF makes it NULL, so the result is NULL instead of an error or infinity
   - [ ] To turn NULL into 0
   > Dividing by NULL gives NULL, an honest "undefined".
5. A cleaning rule maps 'jkt' to 'Jakarta'. Why write such rules down?
   - [ ] SQL requires comments
   - [x] They are decisions that change the numbers, and others need to know and agree with them
   - [ ] So the query runs faster
   > Cleaning is judgement, not just code. Documented rules can be reviewed and reused.
<!-- /quiz -->
