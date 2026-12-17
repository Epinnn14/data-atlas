---
title: pandas for people who know SQL
level: intermediate
minutes: 35
summary: DataFrames and Series, reading the sample CSV files with the right types, and the pandas way to filter, pick columns, add columns, group, join and sort, side by side with the SQL you already know.
---

## Why an analyst needs both

SQL is the best tool for getting data out of a database. Analysis often goes further: statistics, a test, a chart, a model, a file a colleague sent by email. For that, analysts load the data into **pandas**, the Python library for tables. pandas also runs here in your browser; the sample data is in the working folder as one CSV file per table.

This lesson assumes Python basics (variables, lists, dictionaries, functions). If those are new, [codepedia](https://epinnn14.github.io/codepedia/) teaches them first.

## DataFrames and Series

A **DataFrame** is a table: named columns, each with one type, and an **index** that labels the rows. One column on its own is a **Series**.

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
print(orders.shape)          # (rows, columns)
print(orders.dtypes)         # the type of each column
print(orders.head(3))
~~~

`parse_dates` turns the text column into real timestamps; without it `ordered_at` stays text, with all the problems from the lesson on types. Always check `dtypes` after loading a file: CSV has no types, so pandas guesses.

## The same questions, in pandas

<!-- viz: sql-pandas -->

Filtering uses a **boolean mask**: a comparison gives a Series of `True`/`False`, and `df[mask]` keeps the `True` rows. Combine conditions with `&` (and), `|` (or), `~` (not), with brackets around each one:

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
done = orders[(orders["status"] == "completed") & (orders["payment"].isin(["card", "cash"]))]
print(len(done), "completed card or cash orders")
print(done[["order_id", "ordered_at", "payment"]].head())
~~~

Grouping is `groupby` followed by an aggregate. `.agg` names the output columns, like `AS` in SQL:

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv")
per_payment = (
    orders[orders["status"] == "completed"]
    .groupby("payment")
    .agg(orders=("order_id", "count"), customers=("customer_id", "nunique"))
    .sort_values("orders", ascending=False)
)
print(per_payment)
~~~

Joining is `merge`, which is an inner join by default; `how="left"` gives a left join. New columns come from arithmetic on whole columns at once, never a loop over rows:

~~~python run
import pandas as pd

items = pd.read_csv("order_items.csv")
products = pd.read_csv("products.csv")
lines = items.merge(products, on="product_id")
lines["line_total"] = lines["quantity"] * lines["unit_price"]
print(lines.groupby("category")["line_total"].sum().sort_values(ascending=False))
~~~

A chain of methods, one per line inside brackets, reads top to bottom like a SQL query. Each step returns a new DataFrame, so you can stop the chain anywhere and look.

## Things that differ from SQL

- **The index.** After `groupby`, the group keys become the index. `.reset_index()` turns them back into columns when you need a plain table.
- **Missing values** are `NaN` (or `NaT` for times, `<NA>` for some types). `isna()` is pandas' `IS NULL`, and like SQL, most aggregates skip them.
- **Order.** A DataFrame does keep its row order, unlike a SQL table. Still, sort explicitly before showing a "top N": the order after a merge or groupby is not always what you expect.
- **Copies.** `df[mask]` gives a new DataFrame. Changing it later can trigger a warning about setting values on a copy; write `.copy()` after filtering when you plan to add columns.

<!-- exercise: city-revenue | Revenue per city in pandas -->
Write `city_revenue(orders, items, stores)` that returns a **Series** with the revenue of **completed** orders per store city: indexed by city, the values `quantity * unit_price` summed, sorted from highest to lowest.

~~~python starter
import pandas as pd

def city_revenue(orders, items, stores):
    # keep completed orders, join items and stores, sum quantity * unit_price per city
    raise NotImplementedError

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
stores = pd.read_csv("stores.csv")
print(city_revenue(orders, items, stores))
~~~

~~~python solution
import pandas as pd

def city_revenue(orders, items, stores):
    done = orders[orders["status"] == "completed"]
    lines = done.merge(items, on="order_id").merge(stores, on="store_id")
    lines["revenue"] = lines["quantity"] * lines["unit_price"]
    return lines.groupby("city")["revenue"].sum().sort_values(ascending=False)

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
stores = pd.read_csv("stores.csv")
print(city_revenue(orders, items, stores))
~~~

~~~python tests
import pandas as pd

O = pd.read_csv("orders.csv")
I = pd.read_csv("order_items.csv")
S = pd.read_csv("stores.csv")

def test_series():
    """returns a Series indexed by city"""
    r = city_revenue(O, I, S)
    assert isinstance(r, pd.Series), f"got {type(r).__name__}"
    assert set(r.index) == {"Jakarta", "Surabaya", "Bandung", "Yogyakarta", "Medan"}

def test_values():
    """Jakarta earned 14 615 000 and Medan 2 321 000"""
    r = city_revenue(O, I, S)
    assert r["Jakarta"] == 14615000 and r["Medan"] == 2321000, r.to_dict()

def test_sorted():
    """sorted from highest to lowest"""
    r = city_revenue(O, I, S)
    assert list(r.values) == sorted(r.values, reverse=True)

def test_only_completed():
    """cancelled orders do not count"""
    o = pd.DataFrame({"order_id": [1, 2], "store_id": [1, 1], "status": ["completed", "cancelled"]})
    i = pd.DataFrame({"order_id": [1, 2], "product_id": [1, 1], "quantity": [2, 5], "unit_price": [10, 10]})
    s = pd.DataFrame({"store_id": [1], "city": ["X"]})
    assert city_revenue(o, i, s)["X"] == 20
~~~

<!-- hint: `orders[orders["status"] == "completed"]`, then `.merge(items, on="order_id").merge(stores, on="store_id")`. -->
<!-- hint: Add a column `quantity * unit_price`, then `groupby("city")[...].sum().sort_values(ascending=False)`. -->
<!-- /exercise -->

<!-- exercise: payment-counts | Completed orders per payment method -->
Write `completed_by_payment(orders)` that returns a Series counting the **completed** orders per `payment`, most used first.

~~~python starter
import pandas as pd

def completed_by_payment(orders):
    return orders.groupby("payment").size()

print(completed_by_payment(pd.read_csv("orders.csv")))
~~~

~~~python solution
import pandas as pd

def completed_by_payment(orders):
    done = orders[orders["status"] == "completed"]
    return done.groupby("payment").size().sort_values(ascending=False)

print(completed_by_payment(pd.read_csv("orders.csv")))
~~~

~~~python tests
import pandas as pd

O = pd.read_csv("orders.csv")

def test_counts():
    """counts only completed orders: 240 by QRIS"""
    r = completed_by_payment(O)
    assert r["qris"] == 240, r.to_dict()
    assert r.sum() == 546

def test_order():
    """the most used method comes first"""
    r = completed_by_payment(O)
    assert list(r.index)[:2] == ["qris", "ewallet"], list(r.index)
~~~

<!-- hint: Filter first, then `groupby("payment").size()`, then `.sort_values(ascending=False)`. -->
<!-- /exercise -->

<!-- quiz -->
1. What does `orders[orders["status"] == "completed"]` do?
   - [x] Keeps the rows where the mask is True, like WHERE in SQL
   - [ ] Changes every status to completed
   - [ ] Returns True or False
   > The comparison makes a boolean Series, and indexing with it keeps the matching rows.
2. Why write `(a == 1) & (b == 2)` with brackets?
   - [ ] Brackets make it faster
   - [x] `&` binds more tightly than `==` in Python, so without brackets the expression means something else
   - [ ] `&` only works on strings
   > Python evaluates & before ==, so each comparison needs its own brackets.
3. After `orders.groupby("payment").size()`, where are the payment methods?
   - [x] In the index of the resulting Series
   - [ ] In a column called payment
   - [ ] They are dropped
   > Group keys become the index; reset_index() turns them back into a column.
4. Why pass `parse_dates=["ordered_at"]` to `read_csv`?
   - [ ] To sort the rows by date
   - [x] CSV has no types; without it the column stays text and date operations do not work
   - [ ] To remove missing dates
   > Check dtypes after every load: pandas guesses, and text that looks like a date is still text.
<!-- /quiz -->
