---
title: File formats: CSV, JSON and Parquet
level: intermediate
minutes: 35
summary: How data travels between systems: CSV and its traps, reading it with explicit types, nested JSON from APIs and flattening it into rows, and why column-oriented formats such as Parquet are the standard for analytics.
---

## Data arrives as files

Before data can be modelled it has to arrive. Most of it comes as files: exports from an application, a supplier's price list, events from an app, a daily dump from a payment provider. A data engineer's first job is reading those files correctly, every day, even when they change.

## CSV: simple, and full of traps

CSV is plain text with one line per row. Everything reads it, which is its strength. It has no types, no standard for dates or decimals, and several dialects (comma or semicolon, quotes, header or not). DuckDB's `read_csv` sniffs the dialect and guesses types:

~~~sql run
DESCRIBE SELECT * FROM read_csv('raw_customers.csv');
~~~

The guess made `customer_id` a number and left `signup_date` as text, because two formats are mixed. Guesses change when the data changes: a file where every phone number happens to be digits might be read as a number next month, and the leading zeros vanish. In a pipeline, **state the types**, and read problem columns as text to clean them yourself:

~~~sql run
SELECT *
FROM read_csv('raw_customers.csv', header = true,
              columns = {'customer_id': 'VARCHAR', 'name': 'VARCHAR', 'city': 'VARCHAR',
                         'signup_date': 'VARCHAR', 'phone': 'VARCHAR'})
LIMIT 5;
~~~

`COPY ... TO` writes the other way, with the dialect you choose:

~~~sql run
COPY (SELECT store_id, city, area FROM stores) TO 'stores_export.csv' (HEADER, DELIMITER ';');
SELECT * FROM read_csv('stores_export.csv', delim = ';', header = true);
~~~

## JSON: nested data from APIs

Web APIs and apps send **JSON**: objects with named fields, which can contain lists and other objects. An order from a delivery app might look like this, with the customer and the items nested inside:

~~~python run
import json
import pandas as pd

payload = """[
  {"id": "GF-1", "placed": "2025-12-01T09:12:00", "customer": {"id": 18, "city": "Surabaya"},
   "items": [{"sku": "COLD-BREW", "qty": 1, "price": 35000}, {"sku": "CROISSANT", "qty": 2, "price": 26000}]},
  {"id": "GF-2", "placed": "2025-12-01T09:40:00", "customer": {"id": 77, "city": "Jakarta"},
   "items": [{"sku": "LATTE", "qty": 1, "price": 32000}]}
]"""
orders = json.loads(payload)
lines = pd.json_normalize(orders, record_path="items", meta=["id", "placed", ["customer", "city"]])
print(lines)
~~~

`json_normalize` turns the nested structure into a table: `record_path` names the list that becomes rows (one per item), and `meta` lists the fields from the parent to repeat on each row. This is the same normalising as in the modelling lessons, done on arrival.

## Parquet and column storage

For analytics, files are usually stored as **Parquet** (or ORC). The difference from CSV is the layout:

<!-- viz: row-column -->

- **Columnar**: values of one column are stored together, so a query that uses three of thirty columns reads a tenth of the file.
- **Typed**: the schema travels with the data; no guessing.
- **Compressed**: similar values side by side compress very well. A Parquet file is often 5 to 10 times smaller than the same CSV.
- **With statistics**: each block records the minimum and maximum of each column, so a query for December can skip blocks that only hold January.

The compression effect is easy to see even without Parquet: the same values compress better when they are grouped by column.

~~~python run
import zlib
import pandas as pd

orders = pd.read_csv("orders.csv")
by_row = orders.to_csv(index=False).encode()
by_column = "\n".join(",".join(map(str, orders[c])) for c in orders.columns).encode()
print("row layout    ", len(zlib.compress(by_row)), "bytes compressed")
print("column layout ", len(zlib.compress(by_column)), "bytes compressed")
~~~

Big tables are split into many files, often **partitioned** into folders by a column people filter on, such as `date=2025-12-01/`. A query for one day then opens one folder. Data lakes, lakehouses and warehouses all build on these ideas.

<!-- exercise: flatten-api | Flatten an API response -->
Write `flatten(orders)` that takes a list of order dictionaries shaped like the example (each with `id`, `placed`, a `customer` object and an `items` list) and returns a DataFrame with **one row per item** and exactly these columns, in this order: `order_id`, `placed`, `customer_city`, `sku`, `qty`, `price`, `line_total` (qty times price).

~~~python starter
import pandas as pd

def flatten(orders):
    return pd.DataFrame(orders)

sample = [{"id": "GF-1", "placed": "2025-12-01T09:12:00", "customer": {"id": 18, "city": "Surabaya"},
           "items": [{"sku": "COLD-BREW", "qty": 1, "price": 35000}, {"sku": "CROISSANT", "qty": 2, "price": 26000}]}]
print(flatten(sample))
~~~

~~~python solution
import pandas as pd

def flatten(orders):
    df = pd.json_normalize(orders, record_path="items", meta=["id", "placed", ["customer", "city"]])
    df = df.rename(columns={"id": "order_id", "customer.city": "customer_city"})
    df["line_total"] = df["qty"] * df["price"]
    return df[["order_id", "placed", "customer_city", "sku", "qty", "price", "line_total"]]

sample = [{"id": "GF-1", "placed": "2025-12-01T09:12:00", "customer": {"id": 18, "city": "Surabaya"},
           "items": [{"sku": "COLD-BREW", "qty": 1, "price": 35000}, {"sku": "CROISSANT", "qty": 2, "price": 26000}]}]
print(flatten(sample))
~~~

~~~python tests
DATA = [
    {"id": "A", "placed": "2025-12-01T09:00:00", "customer": {"id": 1, "city": "Medan"},
     "items": [{"sku": "X", "qty": 2, "price": 10}, {"sku": "Y", "qty": 1, "price": 5}]},
    {"id": "B", "placed": "2025-12-02T10:00:00", "customer": {"id": 2, "city": "Bandung"},
     "items": [{"sku": "X", "qty": 3, "price": 10}]},
]

def test_rows():
    """one row per item: 3 rows"""
    assert len(flatten(DATA)) == 3

def test_columns():
    """the seven columns, in order"""
    assert list(flatten(DATA).columns) == ["order_id", "placed", "customer_city", "sku", "qty", "price", "line_total"]

def test_values():
    """each item carries its order and city, and the line total"""
    df = flatten(DATA)
    assert list(df["order_id"]) == ["A", "A", "B"]
    assert list(df["customer_city"]) == ["Medan", "Medan", "Bandung"]
    assert list(df["line_total"]) == [20, 5, 30]
~~~

<!-- hint: `pd.json_normalize(orders, record_path="items", meta=["id", "placed", ["customer", "city"]])` gives one row per item; the nested city arrives as `customer.city`. -->
<!-- hint: Rename the columns, add `line_total`, then select the columns in the order asked. -->
<!-- /exercise -->

<!-- quiz -->
1. Why should a pipeline state column types instead of letting the CSV reader guess?
   - [x] Guesses depend on the data and can change from one file to the next, for example dropping leading zeros
   - [ ] Guessing is slower
   - [ ] CSV readers cannot guess types
   > A pipeline must read today's file and next month's file the same way.
2. What does `record_path="items"` do in `json_normalize`?
   - [ ] Deletes the items
   - [x] Makes one row per element of the items list
   - [ ] Sorts by items
   > The parent fields listed in meta are repeated on each item row.
3. Why is Parquet faster than CSV for `SELECT SUM(amount)`?
   - [x] It stores each column separately, so only the amount column is read, and it is compressed
   - [ ] Parquet files are text
   - [ ] Parquet sorts the data
   > Columnar layout and compression mean far fewer bytes read.
4. A table is partitioned into folders by date. What does that speed up?
   - [ ] Every query equally
   - [x] Queries that filter on date, because they open only the folders they need
   - [ ] Writing new columns
   > Partition on what people filter by.
<!-- /quiz -->
