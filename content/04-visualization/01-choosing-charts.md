---
title: Choosing the right chart
level: intermediate
minutes: 30
summary: Start from the question, not the chart type. Which chart answers comparison, change over time, distribution, relationship and part-of-whole questions, why most pies should be bars, and reshaping data with pivot tables before plotting.
---

## Start from the question

A chart is an answer to a question, drawn so the eye gets it faster than from a table. The same table can answer several questions, and each needs a different chart:

| The question | The chart |
| --- | --- |
| How do categories compare? | bar chart, sorted, starting at zero |
| How did it change over time? | line chart, time on the horizontal axis |
| How are the values spread? | histogram or box plot |
| Do two measures move together? | scatter plot |
| What share of a whole is each part? | a sorted bar chart; a pie only for two or three parts |
| Where in a grid of two categories? | heatmap, as in a cohort table |

<!-- viz: chart-choice -->

## What the eye is good at

People compare **positions on a common scale** very accurately: the ends of bars along one axis, points on a line. They are worse at lengths without a common baseline (the upper parts of stacked bars), worse still at angles and areas (pie slices, bubbles), and bad at colour shades. Charts that encode the important comparison as position are easier to read correctly.

That is the reason behind the rules: bars sorted by value so the order is visible, bars starting at zero because their length is the message, lines for time because the slope is the message. A line chart does not have to start at zero; a bar chart does.

## Reshaping before plotting

Most plotting functions want one column per line or bar group. Tidy data (one row per month and city) is the right shape for analysis; for a chart with one line per city you **pivot** it wide:

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
stores = pd.read_csv("stores.csv")

lines = orders[orders["status"] == "completed"].merge(items, on="order_id").merge(stores, on="store_id")
lines["revenue"] = lines["quantity"] * lines["unit_price"]
lines["month"] = lines["ordered_at"].dt.to_period("M").dt.to_timestamp()

wide = lines.pivot_table(index="month", columns="city", values="revenue", aggfunc="sum")
print(wide.head())
~~~

Medan shows `NaN` before June: the store did not exist yet. That is different from a month with no sales, where 0 is the true value. For the chart it matters: a line dropping to zero says "sales collapsed", a gap says "no store". Fill with 0 only where 0 is true.

## Fewer, clearer charts

One chart, one message. If a chart needs a paragraph to explain, it is probably two charts, or a table. And when exact values matter more than the pattern (a price list, a short ranking), a well-formatted table is often better than any chart.

<!-- exercise: monthly-wide | Revenue per month and city, ready to plot -->
Write `monthly_by_city(orders, items, stores)` that returns a DataFrame with one row per month (the index: the first day of the month as a timestamp), one column per store city, and the revenue of completed orders in each cell. Fill the cells without sales with 0, and sort the index.

~~~python starter
import pandas as pd

def monthly_by_city(orders, items, stores):
    lines = orders.merge(items, on="order_id").merge(stores, on="store_id")
    return lines

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
stores = pd.read_csv("stores.csv")
print(monthly_by_city(orders, items, stores))
~~~

~~~python solution
import pandas as pd

def monthly_by_city(orders, items, stores):
    lines = orders[orders["status"] == "completed"].merge(items, on="order_id").merge(stores, on="store_id")
    lines["revenue"] = lines["quantity"] * lines["unit_price"]
    lines["month"] = lines["ordered_at"].dt.to_period("M").dt.to_timestamp()
    wide = lines.pivot_table(index="month", columns="city", values="revenue", aggfunc="sum", fill_value=0)
    return wide.sort_index()

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
stores = pd.read_csv("stores.csv")
print(monthly_by_city(orders, items, stores))
~~~

~~~python tests
import pandas as pd

O = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
I = pd.read_csv("order_items.csv")
S = pd.read_csv("stores.csv")

def test_shape():
    """12 months by 5 cities"""
    w = monthly_by_city(O, I, S)
    assert w.shape == (12, 5), w.shape
    assert set(w.columns) == {"Jakarta", "Surabaya", "Bandung", "Yogyakarta", "Medan"}

def test_january():
    """January: Jakarta 709 000, Medan 0"""
    w = monthly_by_city(O, I, S)
    jan = w.loc[pd.Timestamp("2025-01-01")]
    assert jan["Jakarta"] == 709000 and jan["Medan"] == 0, jan.to_dict()

def test_total():
    """all cells add up to the year's revenue"""
    assert monthly_by_city(O, I, S).to_numpy().sum() == 39239000

def test_sorted():
    """months in order"""
    assert monthly_by_city(O, I, S).index.is_monotonic_increasing
~~~

<!-- hint: Completed orders only, then a `revenue` column and a `month` column with `.dt.to_period("M").dt.to_timestamp()`. -->
<!-- hint: `pivot_table(index="month", columns="city", values="revenue", aggfunc="sum", fill_value=0)`. -->
<!-- /exercise -->

<!-- quiz -->
1. Which chart fits "how did revenue change over the year?"
   - [x] A line chart with the months on the horizontal axis
   - [ ] A pie chart of revenue per month
   - [ ] A scatter plot
   > Change over time is a slope, and lines show slopes best.
2. Why should a bar chart start at zero?
   - [ ] It is a rule of the plotting library
   - [x] The length of a bar is what the eye compares, and a cut axis makes small differences look large
   - [ ] Bars cannot be drawn otherwise
   > Line charts can zoom in on a range; bars cannot without misleading.
3. Why are sorted bars usually better than a pie for shares?
   - [x] People compare positions along one axis far more accurately than angles
   - [ ] Pies cannot show percentages
   - [ ] Bars use less space
   > A pie works for two or three parts; beyond that a sorted bar chart is clearer.
4. A new store has no rows before its opening month. What should its cells be in a monthly table for a line chart?
   - [ ] 0, so the line is complete
   - [x] Missing, so the line starts when the store opened
   - [ ] The average of the other months
   > Zero would claim the store sold nothing; the truth is that it did not exist.
<!-- /quiz -->
