---
title: A/B tests and statistical significance
level: advanced
minutes: 40
summary: Comparing two versions fairly with a randomised experiment, the null hypothesis and the p-value, a test for two conversion rates, how many visitors a test needs, and the mistakes that make A/B tests lie.
---

## Did the change work?

Kopi Kita's app team made a new checkout button. In the week after launch, 21.5% of visitors who reached checkout paid, up from 20% the week before. Did the button do it? Maybe. The week after launch was also payday week, and a new promo started. Comparing **before and after** mixes the change with everything else that changed.

An **A/B test** removes that problem: during the same period, each visitor is assigned **at random** to the old version (A) or the new one (B). Randomisation makes the two groups alike in every other way, on average, so a difference in results can be blamed on the button.

## Could it be chance?

Even with two identical versions, the two groups would not convert at exactly the same rate; random variation alone makes them differ a little. So the question is: is the difference larger than chance alone would usually produce?

Statistics answers it backwards. Assume the **null hypothesis**, that B makes no difference. The **p-value** is the probability of seeing a difference at least as large as the one observed if that were true. A small p-value says the data would be surprising without a real effect. By convention, p < 0.05 is called **statistically significant**.

<!-- viz: ab-test -->

Move the sliders: the same 2 point difference is pure noise with 400 visitors per version and convincing with 4 000. Significance depends on the size of the effect **and** on the amount of data.

## A test for two conversion rates

With $x_A$ conversions out of $n_A$ visitors and $x_B$ out of $n_B$, the rates are $p_A = x_A / n_A$ and $p_B = x_B / n_B$. Under the null hypothesis both share the pooled rate $\hat p = (x_A + x_B)/(n_A + n_B)$, and the difference divided by its standard error is approximately standard normal:

<!-- formula: Two-proportion z-test -->
$$z = \frac{p_B - p_A}{\sqrt{\hat p (1 - \hat p)\left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}$$

The two-sided p-value is the probability that a standard normal value is further from 0 than $|z|$. Python's `math.erf` gives the normal distribution without any library: $\Phi(x) = \tfrac12\left(1 + \operatorname{erf}(x/\sqrt 2)\right)$.

~~~python run
import math

def phi(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))

xa, na, xb, nb = 400, 2000, 455, 2000
pa, pb = xa / na, xb / nb
pool = (xa + xb) / (na + nb)
z = (pb - pa) / math.sqrt(pool * (1 - pool) * (1 / na + 1 / nb))
p = 2 * (1 - phi(abs(z)))
print(f"A {pa:.1%}  B {pb:.1%}  z = {z:.2f}  p = {p:.3f}")
~~~

Report the difference with its confidence interval too, not only the p-value: "B converts 2.75 points better (95% CI 0.2 to 5.3)" tells the business how big the effect might be, which "p = 0.04" does not.

## How many visitors?

Decide the size of the test **before** starting. The smaller the effect you want to detect, the more data you need, roughly with the square: half the effect needs four times the visitors. For a 5% significance level and 80% **power** (the chance to detect a real effect of that size), a standard formula per group is

<!-- formula: Sample size per group for two proportions -->
$$n = \frac{(1.96 + 0.84)^2 \left(p_A(1-p_A) + p_B(1-p_B)\right)}{(p_B - p_A)^2}$$

## How A/B tests go wrong

- **Peeking.** Checking every day and stopping the first time p < 0.05 makes false winners far more common than 5%. Fix the sample size first, then look once.
- **Many metrics.** Test twenty metrics and one will be "significant" by chance. Choose the main metric before the test.
- **Significant is not important.** With millions of users, a 0.01 point difference can be significant and worth nothing. Look at the size of the effect.
- **Not significant is not "no effect".** It may mean the test was too small to see it.
- **Broken randomisation.** If the groups differ in size much more than chance allows (a sample ratio mismatch), something in the assignment is wrong; do not trust the result.

<!-- exercise: z-test | A two-proportion z-test -->
Write `two_proportion_test(xa, na, xb, nb)` that returns a dictionary with:

- `"diff"`: $p_B - p_A$,
- `"z"`: the z statistic with the pooled rate, as in the formula,
- `"p"`: the two-sided p-value.

Use only `math`.

~~~python starter
import math

def two_proportion_test(xa, na, xb, nb):
    pa, pb = xa / na, xb / nb
    return {"diff": pb - pa, "z": 0.0, "p": 1.0}

print(two_proportion_test(400, 2000, 455, 2000))
~~~

~~~python solution
import math

def phi(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))

def two_proportion_test(xa, na, xb, nb):
    pa, pb = xa / na, xb / nb
    pool = (xa + xb) / (na + nb)
    z = (pb - pa) / math.sqrt(pool * (1 - pool) * (1 / na + 1 / nb))
    return {"diff": pb - pa, "z": z, "p": 2 * (1 - phi(abs(z)))}

print(two_proportion_test(400, 2000, 455, 2000))
~~~

~~~python tests
def test_known_case():
    """400/2000 against 455/2000 gives z about 2.12 and p about 0.034"""
    r = two_proportion_test(400, 2000, 455, 2000)
    assert approx(r["diff"], 0.0275)
    assert abs(r["z"] - 2.1213) < 0.001, r["z"]
    assert abs(r["p"] - 0.0339) < 0.001, r["p"]

def test_no_difference():
    """equal rates give z = 0 and p = 1"""
    r = two_proportion_test(50, 500, 50, 500)
    assert abs(r["z"]) < 1e-9 and abs(r["p"] - 1) < 1e-9

def test_symmetric():
    """swapping A and B flips the sign of z, not the p-value"""
    a = two_proportion_test(40, 400, 60, 400)
    b = two_proportion_test(60, 400, 40, 400)
    assert approx(a["z"], -b["z"]) and approx(a["p"], b["p"])
~~~

<!-- hint: The pooled rate is `(xa + xb) / (na + nb)`; the denominator is `math.sqrt(pool * (1 - pool) * (1 / na + 1 / nb))`. -->
<!-- hint: `phi(x) = 0.5 * (1 + math.erf(x / math.sqrt(2)))` and `p = 2 * (1 - phi(abs(z)))`. -->
<!-- /exercise -->

<!-- exercise: sample-size | Plan the size of a test -->
Write `sample_size(pa, pb)` that returns the number of visitors needed **per group**, rounded **up** to a whole number, with the formula from the lesson (5% significance, 80% power, so the constants 1.96 and 0.84).

~~~python starter
import math

def sample_size(pa, pb):
    return 1000

print(sample_size(0.20, 0.22))
~~~

~~~python solution
import math

def sample_size(pa, pb):
    n = (1.96 + 0.84) ** 2 * (pa * (1 - pa) + pb * (1 - pb)) / (pb - pa) ** 2
    return math.ceil(n)

print(sample_size(0.20, 0.22))
~~~

~~~python tests
def test_two_points():
    """detecting 20% to 22% needs 6 500 visitors per group"""
    assert sample_size(0.20, 0.22) == 6500, sample_size(0.20, 0.22)

def test_half_effect():
    """half the effect needs about four times the visitors"""
    ratio = sample_size(0.20, 0.21) / sample_size(0.20, 0.22)
    assert 3.7 < ratio < 4.2, ratio

def test_whole_number():
    """returns a whole number"""
    assert isinstance(sample_size(0.1, 0.15), int)
~~~

<!-- hint: `math.ceil` rounds up. -->
<!-- /exercise -->

<!-- quiz -->
1. Why does an A/B test assign visitors at random instead of comparing before and after?
   - [x] Randomising makes the groups alike in everything else, so the difference can be blamed on the change
   - [ ] Random assignment gives larger samples
   - [ ] Before-and-after comparisons cannot be computed
   > Before and after also differ in season, promotions and news; randomisation removes those differences on average.
2. What does p = 0.03 mean?
   - [ ] There is a 3% chance that B is better
   - [x] If B made no difference, a result at least this extreme would happen about 3% of the time
   - [ ] B is 3% better than A
   > The p-value is computed assuming the null hypothesis is true.
3. You check the test every morning and stop as soon as p < 0.05. What is the problem?
   - [ ] Nothing, you stop as early as possible
   - [x] Repeated looks make a false "significant" result much more likely than 5%
   - [ ] The p-value becomes too small
   > Decide the sample size in advance and look once, or use methods designed for sequential testing.
4. A test with 5 million users finds a significant 0.02 point increase. What should you conclude?
   - [ ] The change is important because it is significant
   - [x] The effect is real but tiny; whether it matters is a business question
   - [ ] The test is broken
   > With enough data almost any difference is significant. Judge the size of the effect.
<!-- /quiz -->
