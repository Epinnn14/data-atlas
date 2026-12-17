---
title: Samples, uncertainty and confidence intervals
level: intermediate
minutes: 35
summary: Why a number computed from a sample is uncertain, the standard error and how it shrinks with more data, confidence intervals and what they do and do not mean, and the bootstrap for when the formula does not fit.
---

## Every number has a margin

Kopi Kita asks 60 customers how much they would pay for a new drink and gets an average of 31 000 rupiah. Ask 60 other customers and the average will be different. A number computed from a **sample** estimates a number about the whole **population**, and it comes with uncertainty. An analyst who reports "31 000" without saying how sure it is reports half an answer.

## The standard error

The spread of the individual answers is the standard deviation, $s$. The uncertainty of their **average** is much smaller, and it shrinks as the sample grows:

<!-- formula: Standard error of a mean -->
$$\mathrm{SE} = \frac{s}{\sqrt{n}}$$

Because of the square root, four times as much data halves the uncertainty. That is why going from 100 to 400 answers is worth it, and going from 10 000 to 40 000 rarely is.

## Confidence intervals

For a mean of a reasonably large sample, the 95% **confidence interval** is

<!-- formula: 95% confidence interval for a mean -->
$$\bar x \pm 1.96 \cdot \frac{s}{\sqrt{n}}$$

~~~python run
import math
import pandas as pd

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = orders[orders["status"] == "completed"].merge(items, on="order_id").groupby("order_id")["value"].sum()

sample = value.sample(50, random_state=1)
mean, sd, n = sample.mean(), sample.std(), len(sample)
half = 1.96 * sd / math.sqrt(n)
print(f"sample of {n}: {mean:,.0f} ± {half:,.0f}  ->  [{mean - half:,.0f}, {mean + half:,.0f}]")
print(f"all {len(value)} orders: {value.mean():,.0f}")
~~~

What "95%" means is subtle. The method produces intervals that contain the true value in 95% of samples. For any one interval, the true value is either inside or not; you do not know which. Draw many samples and watch:

<!-- viz: ci-sampling -->

Two practical rules follow. If two intervals overlap a lot, the data does not show a clear difference between the groups. And an interval that is too wide to decide anything means you need more data, not a different statistic.

## The bootstrap

The formula above assumes a mean of a large enough sample. For a median, a ratio, or a small skewed sample there is a simple, general method: the **bootstrap**. Treat the sample as a stand-in for the population, draw many new samples from it **with replacement**, compute the statistic each time, and take the middle 95% of the results as the interval.

~~~python run
import numpy as np
import pandas as pd

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = orders[orders["status"] == "completed"].merge(items, on="order_id").groupby("order_id")["value"].sum()
sample = value.sample(50, random_state=1).to_numpy()

rng = np.random.default_rng(0)
medians = [np.median(rng.choice(sample, size=len(sample), replace=True)) for _ in range(2000)]
lo, hi = np.percentile(medians, [2.5, 97.5])
print(f"median {np.median(sample):,.0f}, 95% bootstrap interval [{lo:,.0f}, {hi:,.0f}]")
~~~

A fixed random seed (`default_rng(0)`) makes the result repeatable, which matters when someone checks your work.

## Samples that lie

No formula fixes a sample that is not representative. Customers who answer an app survey are the ones who use the app; customers who leave reviews are the very happy and the very angry. The margin of error measures **random** error only. Ask first who could have ended up in the sample, and who could not.

<!-- exercise: mean-ci | A 95% interval for a mean -->
Write `mean_ci(values)` that returns a tuple `(low, high)`: the 95% confidence interval for the mean, using $\bar x \pm 1.96 \cdot s / \sqrt{n}$ with the sample standard deviation ($n - 1$ in the denominator, which is pandas' default).

~~~python starter
import math
import pandas as pd

def mean_ci(values):
    s = pd.Series(values, dtype=float)
    return (s.min(), s.max())

print(mean_ci([20, 25, 30, 35, 40]))
~~~

~~~python solution
import math
import pandas as pd

def mean_ci(values):
    s = pd.Series(values, dtype=float)
    half = 1.96 * s.std() / math.sqrt(len(s))
    return (s.mean() - half, s.mean() + half)

print(mean_ci([20, 25, 30, 35, 40]))
~~~

~~~python tests
import math

def test_values():
    """[20, 25, 30, 35, 40] gives 30 ± 6.93"""
    lo, hi = mean_ci([20, 25, 30, 35, 40])
    half = 1.96 * math.sqrt(62.5) / math.sqrt(5)
    assert approx([lo, hi], [30 - half, 30 + half]), (lo, hi)

def test_shrinks():
    """four times the data halves the width"""
    small = [10, 20, 30, 40]
    lo1, hi1 = mean_ci(small)
    lo2, hi2 = mean_ci(small * 4)
    ratio = (hi2 - lo2) / (hi1 - lo1)
    assert 0.4 < ratio < 0.55, ratio
~~~

<!-- hint: `s.std()` already divides by n − 1. The half-width is `1.96 * s.std() / math.sqrt(len(s))`. -->
<!-- /exercise -->

<!-- exercise: bootstrap | A bootstrap interval for the median -->
Write `bootstrap_median_ci(values, n_boot=2000, seed=0)` that returns `(low, high)`, the 2.5th and 97.5th percentiles of the medians of `n_boot` resamples. Use `rng = np.random.default_rng(seed)` and `rng.choice(values, size=len(values), replace=True)` for each resample, in a loop, so the result matches the tests.

~~~python starter
import numpy as np

def bootstrap_median_ci(values, n_boot=2000, seed=0):
    values = np.asarray(values, dtype=float)
    return (np.median(values), np.median(values))

print(bootstrap_median_ci([22, 28, 32, 35, 60, 64, 95, 120]))
~~~

~~~python solution
import numpy as np

def bootstrap_median_ci(values, n_boot=2000, seed=0):
    values = np.asarray(values, dtype=float)
    rng = np.random.default_rng(seed)
    medians = [np.median(rng.choice(values, size=len(values), replace=True)) for _ in range(n_boot)]
    lo, hi = np.percentile(medians, [2.5, 97.5])
    return (float(lo), float(hi))

print(bootstrap_median_ci([22, 28, 32, 35, 60, 64, 95, 120]))
~~~

~~~python tests
import numpy as np

DATA = [22, 28, 32, 35, 60, 64, 95, 120]

def expected(values, n_boot=2000, seed=0):
    rng = np.random.default_rng(seed)
    v = np.asarray(values, dtype=float)
    m = [np.median(rng.choice(v, size=len(v), replace=True)) for _ in range(n_boot)]
    return np.percentile(m, [2.5, 97.5])

def test_matches():
    """matches a bootstrap with the same seed"""
    assert approx(bootstrap_median_ci(DATA), expected(DATA)), bootstrap_median_ci(DATA)

def test_contains_median():
    """the interval contains the sample median"""
    lo, hi = bootstrap_median_ci(DATA)
    assert lo <= np.median(DATA) <= hi and lo < hi
~~~

<!-- hint: Build a list of medians in a loop of `n_boot` rounds, then `np.percentile(medians, [2.5, 97.5])`. -->
<!-- /exercise -->

<!-- quiz -->
1. You quadruple the sample size. What happens to the standard error of the mean?
   - [ ] It is divided by four
   - [x] It is halved
   - [ ] It stays the same
   > SE = s / √n, and √4 = 2.
2. Which statement about one 95% confidence interval is correct?
   - [ ] There is a 95% chance the true mean is inside this particular interval
   - [x] The method gives intervals that contain the true mean in 95% of samples
   - [ ] 95% of the data lies inside the interval
   > The 95% describes the method over many samples, not the data and not one interval.
3. When is the bootstrap especially useful?
   - [x] For statistics such as the median, where no simple formula fits
   - [ ] When the sample is the whole population
   - [ ] To fix a biased sample
   > It works for almost any statistic, but it cannot correct a sample that is not representative.
4. A survey shown only in the app finds that 90% of customers like the app. What is the main problem?
   - [ ] The margin of error is too large
   - [x] The sample only includes app users, so it is not representative of all customers
   - [ ] 90% is too high to be true
   > Selection bias is not measured by any confidence interval.
<!-- /quiz -->
