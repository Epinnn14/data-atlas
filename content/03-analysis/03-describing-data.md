---
title: Describing data
level: intermediate
minutes: 35
summary: The centre of a distribution (mean, median, mode), its spread (range, standard deviation, quartiles and IQR), percentiles, skew and outliers, and why one number is never enough to describe a column.
---

## One column, many numbers

"What is the typical order at Kopi Kita?" sounds like it has one answer. It does not, and choosing which number to report is part of the analyst's job. First compute each order's value:

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = (orders[orders["status"] == "completed"]
         .merge(items, on="order_id")
         .groupby("order_id")["value"].sum())
print(value.describe())
~~~

`describe()` gives the count, mean, standard deviation, minimum, quartiles and maximum in one call.

## The centre

- The **mean** is the sum divided by the count. It uses every value, so one huge order moves it.
- The **median** is the middle value when they are sorted: half the orders are below it. Big orders do not move it.
- The **mode** is the most common value, useful for categories (the most common payment method) more than for amounts.

Here the mean is about 72 000 rupiah but the median is 60 000: a few large orders (bags of beans, group orders) pull the mean up. When mean and median differ a lot, the data is **skewed**, and the median is usually the better "typical" value. Income, house prices, order values and time on a page are all skewed in the same way.

<!-- viz: distribution -->

## The spread

Two cafes can have the same average order and very different customers. Spread measures how far values lie from the centre:

- The **range** is maximum minus minimum: simple, and ruined by a single extreme value.
- The **standard deviation** is roughly the typical distance from the mean. It is in the same unit as the data.
- The **quartiles** split the sorted values into four equal parts: Q1 (25%), the median (50%) and Q3 (75%). The **interquartile range**, IQR = Q3 − Q1, is the width of the middle half, and like the median it ignores extremes.

**Percentiles** generalise this: the 90th percentile is the value 90% of orders stay under. Service targets are often written this way ("90% of orders ready within 6 minutes"), because an average can look fine while a tenth of the customers wait far too long.

## Outliers

A common rule calls a value an **outlier** when it lies more than 1.5 × IQR below Q1 or above Q3. It is a way to find values worth a look, not a rule for deleting them. An outlier is either an error (a price typed with an extra zero) or the most interesting row in the table (a company ordering coffee for a whole office). Find out which before doing anything.

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = orders[orders["status"] == "completed"].merge(items, on="order_id").groupby("order_id")["value"].sum()

q1, q3 = value.quantile([0.25, 0.75])
high = q3 + 1.5 * (q3 - q1)
print(f"Q1 {q1:,.0f}  Q3 {q3:,.0f}  upper fence {high:,.0f}")
print(value[value > high].sort_values(ascending=False).head())
~~~

## Always look at the shape

Very different data can share the same mean and standard deviation. Before trusting summary numbers, plot a histogram: one look shows skew, gaps, two peaks (perhaps two kinds of customers mixed together) and impossible values. The chart lessons come in the next part.

<!-- exercise: summary-numbers | Summary numbers -->
Write `summary(values)` that takes a list or Series of numbers and returns a dictionary with the keys `"mean"`, `"median"`, `"q1"`, `"q3"` and `"iqr"`. Use pandas' default quantile method.

~~~python starter
import pandas as pd

def summary(values):
    s = pd.Series(values)
    return {"mean": s.mean()}

print(summary([1, 2, 3, 4, 100]))
~~~

~~~python solution
import pandas as pd

def summary(values):
    s = pd.Series(values, dtype=float)
    q1, q3 = s.quantile(0.25), s.quantile(0.75)
    return {"mean": s.mean(), "median": s.median(), "q1": q1, "q3": q3, "iqr": q3 - q1}

print(summary([1, 2, 3, 4, 100]))
~~~

~~~python tests
def test_keys():
    """returns mean, median, q1, q3 and iqr"""
    assert set(summary([1, 2, 3])) == {"mean", "median", "q1", "q3", "iqr"}

def test_small():
    """[1, 2, 3, 4, 100]: mean 22, median 3, IQR 2"""
    r = summary([1, 2, 3, 4, 100])
    assert approx([r["mean"], r["median"], r["q1"], r["q3"], r["iqr"]], [22, 3, 2, 4, 2]), r

def test_even_count():
    """the median of an even count is the average of the two middle values"""
    assert approx(summary([10, 20, 30, 40])["median"], 25)
~~~

<!-- hint: `s.quantile(0.25)` and `s.quantile(0.75)` give Q1 and Q3. -->
<!-- /exercise -->

<!-- exercise: find-outliers | Flag the outliers -->
Write `outliers(values)` that returns a list of the values above Q3 + 1.5 × IQR or below Q1 − 1.5 × IQR, in their original order.

~~~python starter
import pandas as pd

def outliers(values):
    s = pd.Series(values)
    return list(s[s > s.mean() * 2])

print(outliers([5, 6, 7, 8, 9, 40]))
~~~

~~~python solution
import pandas as pd

def outliers(values):
    s = pd.Series(values, dtype=float)
    q1, q3 = s.quantile(0.25), s.quantile(0.75)
    iqr = q3 - q1
    return list(s[(s < q1 - 1.5 * iqr) | (s > q3 + 1.5 * iqr)])

print(outliers([5, 6, 7, 8, 9, 40]))
~~~

~~~python tests
def test_high():
    """finds the value far above the rest"""
    assert approx(outliers([5, 6, 7, 8, 9, 40]), [40])

def test_low_and_high():
    """finds values on both sides, in their original order"""
    assert approx(outliers([-50, 10, 11, 12, 13, 14, 90]), [-50, 90])

def test_none():
    """returns an empty list when nothing stands out"""
    assert outliers([10, 11, 12, 13, 14]) == []

def test_fence():
    """a value just inside the fence is not an outlier"""
    assert approx(outliers([1, 1, 1, 1, 2, 3]), [3])
~~~

<!-- hint: Compute Q1, Q3 and the IQR as in the lesson, then keep the values outside both fences with `|`. -->
<!-- /exercise -->

<!-- quiz -->
1. The mean order is 72 000 and the median 60 000. What does that suggest?
   - [x] A right-skewed distribution: some large orders pull the mean up
   - [ ] Most orders are above 72 000
   - [ ] The data has an error
   > When the mean is well above the median, a long right tail is the usual reason.
2. Which measure of spread is not affected by a single extreme value?
   - [ ] The range
   - [ ] The standard deviation
   - [x] The interquartile range
   > The IQR only looks at the middle half of the data.
3. What should you do with an outlier?
   - [ ] Delete it, it distorts the mean
   - [x] Find out whether it is an error or a real, interesting case before deciding
   - [ ] Replace it with the median
   > The 1.5 × IQR rule finds candidates; deciding what they are needs context.
4. Why might a service target use the 90th percentile instead of the mean?
   - [ ] It is easier to compute
   - [x] It says how bad it gets for the slowest tenth, which an average can hide
   - [ ] Means cannot be computed for times
   > A fine average can hide a tail of very long waits.
<!-- /quiz -->
