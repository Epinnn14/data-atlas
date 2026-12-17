---
title: Drawing clear charts with matplotlib
level: intermediate
minutes: 35
summary: The figure and axes model of matplotlib, line, bar, histogram and scatter charts on the sample data, and the habits that turn a default chart into a clear one: sorting, a zero baseline, direct labels, one highlight and a title that states the finding.
---

## Figures and axes

matplotlib is the library most Python charts are drawn with, including pandas' `.plot()`. Its model has two objects: a **figure** is the whole image, and an **axes** is one chart inside it, with its own x and y axis. Create both, draw on the axes, then show the figure:

~~~python run
import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
done = orders[orders["status"] == "completed"]
per_month = done.groupby(done["ordered_at"].dt.to_period("M").dt.to_timestamp()).size()

fig, ax = plt.subplots(figsize=(7, 3.5))
ax.plot(per_month.index, per_month.values, marker="o")
ax.set_title("Completed orders grew until August, then dipped")
ax.set_ylabel("orders")
ax.set_ylim(0, None)
plt.show()
~~~

Calling methods on `ax` (rather than the shortcut `plt.plot`) keeps working when a figure has several charts, so it is a good habit from the start.

## The four charts you will draw most

~~~python run
import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = orders[orders["status"] == "completed"].merge(items, on="order_id").groupby("order_id")["value"].sum()
hour = orders.set_index("order_id").loc[value.index, "ordered_at"].dt.hour

fig, axes = plt.subplots(1, 2, figsize=(9, 3.2))
axes[0].hist(value / 1000, bins=25)
axes[0].set_title("Most orders are under 100k")
axes[0].set_xlabel("order value (thousand rupiah)")
axes[1].scatter(hour, value / 1000, alpha=0.4)
axes[1].set_title("Order value by hour of day")
axes[1].set_xlabel("hour")
fig.tight_layout()
plt.show()
~~~

`hist` for a distribution, `scatter` for two measures, `plot` for a line over time, and `bar` or `barh` for categories. `barh` (horizontal) is the better choice when the category names are long, as product names are: they stay readable without rotating.

## From default to clear

<!-- viz: chart-makeover -->

The defaults draw the data; they do not make the point. Five habits do:

1. **Sort** bars by value, unless the categories have a natural order (months, sizes).
2. **Start bars at zero.**
3. **Label directly**: the value at the end of each bar, the name next to each line, instead of a legend the eye must travel to.
4. **Highlight one thing**: one colour for the bar or line the message is about, grey for the rest.
5. **Say the finding in the title**: "Beans earn twice as much as any drink" instead of "Revenue by product".

And remove what carries no data: heavy gridlines, frames, 3D effects, a different colour for every bar.

<!-- exercise: clear-bars | A clear bar chart -->
Write `bar_chart(values, title)` that takes a pandas Series (index: names, values: numbers) and returns `(fig, ax)` with:

- one **horizontal** bar per item, the **largest at the top**,
- the x axis starting at 0,
- the given title,
- the largest bar in the colour `"#0f6b6b"` and every other bar in `"#bbbbbb"`.

~~~python starter
import pandas as pd
import matplotlib.pyplot as plt

def bar_chart(values, title):
    fig, ax = plt.subplots()
    ax.bar(values.index, values.values)
    return fig, ax

revenue = pd.Series({"Cold Brew": 3.6, "Coffee Beans 250g": 7.5, "Nasi Goreng": 3.1, "Cafe Latte": 2.5})
bar_chart(revenue, "Beans earn twice as much as any drink")
plt.show()
~~~

~~~python solution
import pandas as pd
import matplotlib.pyplot as plt

def bar_chart(values, title):
    ordered = values.sort_values()          # barh draws from the bottom up
    colours = ["#bbbbbb"] * len(ordered)
    colours[-1] = "#0f6b6b"
    fig, ax = plt.subplots()
    ax.barh(ordered.index, ordered.values, color=colours)
    ax.set_xlim(0, None)
    ax.set_title(title)
    return fig, ax

revenue = pd.Series({"Cold Brew": 3.6, "Coffee Beans 250g": 7.5, "Nasi Goreng": 3.1, "Cafe Latte": 2.5})
bar_chart(revenue, "Beans earn twice as much as any drink")
plt.show()
~~~

~~~python tests
import pandas as pd
from matplotlib.colors import to_hex

V = pd.Series({"b": 3.0, "a": 9.0, "d": 1.0, "c": 5.0})

def bars(ax):
    return sorted(ax.patches, key=lambda p: p.get_y())

def test_horizontal():
    """one horizontal bar per item"""
    fig, ax = bar_chart(V, "t")
    ps = bars(ax)
    assert len(ps) == 4
    assert all(abs(p.get_height() - ps[0].get_height()) < 1e-9 for p in ps), "bars should have equal thickness: use barh"
    assert sorted(p.get_width() for p in ps) == [1.0, 3.0, 5.0, 9.0]

def test_largest_on_top():
    """the largest bar is at the top, sorted below it"""
    fig, ax = bar_chart(V, "t")
    widths = [p.get_width() for p in bars(ax)]  # from the bottom up
    assert widths == sorted(widths), widths

def test_zero_and_title():
    """the axis starts at 0 and the title is set"""
    fig, ax = bar_chart(V, "Beans win")
    assert ax.get_xlim()[0] == 0
    assert ax.get_title() == "Beans win"

def test_highlight():
    """only the largest bar is highlighted"""
    fig, ax = bar_chart(V, "t")
    cs = [to_hex(p.get_facecolor()) for p in bars(ax)]
    assert cs[-1] == "#0f6b6b" and set(cs[:-1]) == {"#bbbbbb"}, cs
~~~

<!-- hint: `barh` draws the first item at the bottom, so sort the values from small to large: the largest then ends up on top. -->
<!-- hint: Make a list of colours, all `"#bbbbbb"` except the last one, and pass it as `color=`. -->
<!-- /exercise -->

<!-- quiz -->
1. In matplotlib, what is an axes?
   - [ ] The x and y lines only
   - [x] One chart inside a figure, with its own axes, data and labels
   - [ ] The whole image file
   > A figure can hold several axes; you draw on each with its methods.
2. Why use `barh` for product names?
   - [x] Long labels stay readable without rotating them
   - [ ] Horizontal bars are more accurate
   - [ ] barh sorts automatically
   > Rotated text is slow to read; horizontal bars give names room.
3. Which title helps the reader most?
   - [ ] Revenue by product
   - [x] Beans earn twice as much as any drink
   - [ ] Chart 3
   > A title that states the finding tells the reader what to look for.
4. Why highlight one bar and grey the rest?
   - [ ] To save colour ink
   - [x] It points the eye at the item the message is about
   - [ ] matplotlib can only use two colours
   > Colour should carry meaning; one accent makes the point stand out.
<!-- /quiz -->
