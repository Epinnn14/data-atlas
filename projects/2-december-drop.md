---
title: Mini project: why did December drop?
level: intermediate
minutes: 50
summary: Level 2 put together. Revenue fell 40% from November to December. With pandas, build an order-level table, compare the two months city by city, and check whether the average order changed, then write the answer the owners need.
---

## The brief

The December dashboard shows revenue down 40% against November, and the owners want to know why before they decide anything. You will answer in three steps with pandas, each a function, then summarise.

All three steps start from the sample files, loaded with `pd.read_csv` as in the analysis lessons. Revenue counts **completed** orders only.

<!-- exercise: order-table | Step 1: one row per order -->
Write `order_values(orders, items)` that returns a DataFrame with **one row per completed order** and the columns `order_id`, `customer_id`, `store_id`, `ordered_at` and `value` (the sum of `quantity * unit_price` of its items).

~~~python starter
import pandas as pd

def order_values(orders, items):
    return orders[orders["status"] == "completed"]

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
print(order_values(orders, items).head())
~~~

~~~python solution
import pandas as pd

def order_values(orders, items):
    lines = items.assign(value=items["quantity"] * items["unit_price"])
    value = lines.groupby("order_id", as_index=False)["value"].sum()
    done = orders[orders["status"] == "completed"]
    return done[["order_id", "customer_id", "store_id", "ordered_at"]].merge(value, on="order_id")

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
print(order_values(orders, items).head())
~~~

~~~python tests
import pandas as pd

O = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
I = pd.read_csv("order_items.csv")

def test_rows():
    """546 completed orders, one row each"""
    ov = order_values(O, I)
    assert len(ov) == 546 and ov["order_id"].is_unique, len(ov)

def test_columns():
    """the five columns asked for"""
    assert list(order_values(O, I).columns) == ["order_id", "customer_id", "store_id", "ordered_at", "value"]

def test_value():
    """values add up to the year's revenue, 39 239 000"""
    assert order_values(O, I)["value"].sum() == 39239000
~~~

<!-- hint: Sum the item values per `order_id` first, then merge them onto the completed orders. -->
<!-- /exercise -->

<!-- exercise: compare-cities | Step 2: November against December, per city -->
Write `compare_months(ov, stores)` that takes the table from step 1 and returns a DataFrame indexed by store `city` with the columns `nov_orders`, `dec_orders`, `nov_revenue` and `dec_revenue` (November and December 2025), plus `revenue_change`, December minus November. Cities without orders in a month get 0. Sort by `revenue_change`, the biggest fall first.

~~~python starter
import pandas as pd

def compare_months(ov, stores):
    return ov.merge(stores, on="store_id").groupby("city")["value"].sum()

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
stores = pd.read_csv("stores.csv")
lines = items.assign(value=items["quantity"] * items["unit_price"])
ov = orders[orders["status"] == "completed"].merge(lines.groupby("order_id", as_index=False)["value"].sum(), on="order_id")
print(compare_months(ov, stores))
~~~

~~~python solution
import pandas as pd

def compare_months(ov, stores):
    df = ov.merge(stores, on="store_id")
    month = df["ordered_at"].dt.month
    out = pd.DataFrame({
        "nov_orders": df[month == 11].groupby("city").size(),
        "dec_orders": df[month == 12].groupby("city").size(),
        "nov_revenue": df[month == 11].groupby("city")["value"].sum(),
        "dec_revenue": df[month == 12].groupby("city")["value"].sum(),
    }).fillna(0).astype(int)
    out["revenue_change"] = out["dec_revenue"] - out["nov_revenue"]
    return out.sort_values("revenue_change")

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
stores = pd.read_csv("stores.csv")
lines = items.assign(value=items["quantity"] * items["unit_price"])
ov = orders[orders["status"] == "completed"].merge(lines.groupby("order_id", as_index=False)["value"].sum(), on="order_id")
print(compare_months(ov, stores))
~~~

~~~python tests
import pandas as pd

O = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
I = pd.read_csv("order_items.csv")
S = pd.read_csv("stores.csv")
L = I.assign(value=I["quantity"] * I["unit_price"])
OV = O[O["status"] == "completed"].merge(L.groupby("order_id", as_index=False)["value"].sum(), on="order_id")

def test_columns():
    """one row per city with the five columns"""
    r = compare_months(OV, S)
    assert set(r.index) == {"Jakarta", "Surabaya", "Bandung", "Yogyakarta", "Medan"}
    assert list(r.columns) == ["nov_orders", "dec_orders", "nov_revenue", "dec_revenue", "revenue_change"], list(r.columns)

def test_orders():
    """Jakarta went from 30 to 18 orders; Medan had none in December"""
    r = compare_months(OV, S)
    assert (r.loc["Jakarta", "nov_orders"], r.loc["Jakarta", "dec_orders"]) == (30, 18)
    assert r.loc["Medan", "dec_orders"] == 0

def test_total_change():
    """the changes add up to the fall of 1 908 000"""
    assert compare_months(OV, S)["revenue_change"].sum() == -1908000

def test_sorted():
    """the biggest fall comes first"""
    r = compare_months(OV, S)
    assert r["revenue_change"].is_monotonic_increasing
~~~

<!-- hint: Build each column as a Series grouped by city for one month, put them in one DataFrame, then `fillna(0)`. -->
<!-- hint: `ov["ordered_at"].dt.month == 11` selects November. -->
<!-- /exercise -->

<!-- exercise: aov-check | Step 3: fewer orders, or smaller ones? -->
Revenue = orders × average order value. Write `aov_by_month(ov)` that returns a Series indexed by month number (1 to 12) with the average order value, rounded to whole rupiah. Then compare November (11) and December (12): did customers order less often, or spend less per order?

~~~python starter
import pandas as pd

def aov_by_month(ov):
    return ov.groupby(ov["ordered_at"].dt.month)["value"].sum()

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
lines = items.assign(value=items["quantity"] * items["unit_price"])
ov = orders[orders["status"] == "completed"].merge(lines.groupby("order_id", as_index=False)["value"].sum(), on="order_id")
print(aov_by_month(ov))
~~~

~~~python solution
import pandas as pd

def aov_by_month(ov):
    return ov.groupby(ov["ordered_at"].dt.month)["value"].mean().round()

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
lines = items.assign(value=items["quantity"] * items["unit_price"])
ov = orders[orders["status"] == "completed"].merge(lines.groupby("order_id", as_index=False)["value"].sum(), on="order_id")
print(aov_by_month(ov))
~~~

~~~python tests
import pandas as pd

O = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
I = pd.read_csv("order_items.csv")
L = I.assign(value=I["quantity"] * I["unit_price"])
OV = O[O["status"] == "completed"].merge(L.groupby("order_id", as_index=False)["value"].sum(), on="order_id")

def test_months():
    """one value per month"""
    assert list(aov_by_month(OV).index) == list(range(1, 13))

def test_values():
    """November 67 183, December 63 600"""
    r = aov_by_month(OV)
    assert (r[11], r[12]) == (67183, 63600), (r[11], r[12])
~~~

<!-- hint: The average order value is the mean of `value` per month: `.mean().round()`. -->
<!-- /exercise -->

The average order fell only about 5%, while the number of orders fell from 71 to 45. The drop is about **fewer orders**, concentrated in Jakarta and Medan, not about smaller baskets. That points the owners to questions the data cannot answer alone: was a Jakarta store closed for part of the month, did the Medan till stop sending data, did a promotion end?

<!-- quiz -->
1. December revenue fell 40%, orders fell 37% and the average order fell 5%. What is the main driver?
   - [x] Fewer orders
   - [ ] Smaller orders
   - [ ] Both equally
   > Revenue = orders × average order; the order count moved far more.
2. Medan shows zero orders in December. What should the analyst do before reporting it as a collapse?
   - [ ] Report it, the data says zero
   - [x] Check whether the store was open and whether its data arrived, since zero orders for a whole month is unusual
   - [ ] Fill December with November's numbers
   > A sudden zero is often a data problem. Ask before concluding.
<!-- /quiz -->
