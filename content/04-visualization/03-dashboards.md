---
title: Dashboards, BI tools and telling the story
level: intermediate
minutes: 35
summary: Designing a dashboard around one question and a few compared numbers, what BI tools such as Power BI, Looker Studio, Tableau and Metabase do, the semantic layer that keeps metrics consistent, and turning an analysis into a short story with a recommendation.
---

## A dashboard answers a recurring question

A report answers a question once. A **dashboard** answers the same question every day or week, so people can see when something changes. Before choosing a single chart, write down:

- **Who** looks at it (store managers, the owners, the app team) and **when**.
- **The question** it answers, in one sentence: "Are the stores on track this month?"
- **What they will do** when a number looks bad. If nothing, the number does not belong there.

<!-- viz: dashboard-sketch -->

The layout follows from that:

1. **A few key numbers at the top**, each with a comparison: against last month, the same month last year, or a target. "2.86 M" says nothing; "2.86 M, −40% against November" says something happened.
2. **Trends below**: the key numbers over time.
3. **Breakdowns last**: per store, product or channel, for finding the cause.
4. **Filters** for date range, store and city, so one dashboard serves many people.

Keep it to one screen. Every extra chart makes the important ones harder to find.

## BI tools

**Business intelligence** (BI) tools connect to a database or warehouse, run the queries, draw the charts and share dashboards with access control. The common ones are Power BI (Microsoft), Tableau (Salesforce), Looker and Looker Studio (Google), and open-source Metabase and Apache Superset. They differ in price and style, but the skills carry over: a clean data model underneath, measures defined once, and the design rules above. Analysts usually prepare a tidy table or view in SQL first; the BI tool should only have to sum and filter it.

## The semantic layer

When every chart computes "revenue" with its own formula, two charts will eventually disagree. A **semantic layer** defines measures and their dimensions once, centrally (revenue is `SUM(quantity * unit_price)` over completed orders; it can be split by store, product and month), and every dashboard uses those definitions. Power BI calls them measures, Looker uses LookML, dbt has a semantic layer of its own. In SQL terms it is the view or model from the lesson on changing data, given business names.

The query below is the kind of table a dashboard's top row reads: the latest month, the month before, and the change.

~~~sql run
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_at)::DATE AS month,
         SUM(i.quantity * i.unit_price) AS revenue,
         COUNT(DISTINCT o.order_id)     AS orders
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY 1
)
SELECT month,
       revenue,
       orders,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month)) / LAG(revenue) OVER (ORDER BY month), 1) AS revenue_change_pct
FROM monthly
ORDER BY month DESC
LIMIT 3;
~~~

## From analysis to story

The result of an analysis is a decision, so present it as one. A structure that works in a meeting, an email or a slide:

1. **The answer first**: "Revenue fell 40% in December: Jakarta's orders dropped from 30 to 18 and Medan sold nothing at all."
2. **The evidence**: two or three charts, each with a title that states what it shows.
3. **What it means**, and how sure you are: the size of the effect, the caveats, what could also explain it.
4. **The recommendation**: what to do, and what to check next.

Decision makers read the first sentence and maybe the charts. Put the conclusion where they will see it, not at the end of a tour through every query you ran.

<!-- exercise: kpi-header | The numbers for the top of the dashboard -->
Return one row for **December 2025** with `revenue` (completed orders), `previous` (November's revenue) and `change_pct`, the change in percent rounded to one decimal.

~~~sql starter
SELECT SUM(i.quantity * i.unit_price) AS revenue
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed';
~~~

~~~sql solution
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_at)::DATE AS month,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY 1
),
compared AS (
  SELECT month,
         revenue,
         LAG(revenue) OVER (ORDER BY month) AS previous
  FROM monthly
)
SELECT revenue,
       previous,
       ROUND(100.0 * (revenue - previous) / previous, 1) AS change_pct
FROM compared
WHERE month = DATE '2025-12-01';
~~~

<!-- hint: Compute revenue per month in a CTE, add `LAG(revenue) OVER (ORDER BY month) AS previous` in a second one. -->
<!-- hint: Filter for December only in the last step: in the same step as LAG, the filter would remove November before LAG could see it. -->
<!-- /exercise -->

<!-- quiz -->
1. What should every key number at the top of a dashboard have next to it?
   - [ ] A pie chart
   - [x] A comparison: last period, last year or a target
   - [ ] Its SQL query
   > A number without a reference point cannot tell anyone whether things are good or bad.
2. What problem does a semantic layer solve?
   - [x] Different dashboards computing the same metric in different ways
   - [ ] Slow databases
   - [ ] Choosing colours
   > Measures defined once are computed the same way everywhere.
3. How should a short analysis for the owners start?
   - [ ] With the data sources and the queries used
   - [x] With the answer and what it means for them
   - [ ] With the most complex chart
   > Decision makers may read only the first sentence; put the conclusion there.
4. Why filter for December in the last step, after LAG?
   - [ ] LAG only works on December
   - [x] A filter in the same step runs before the window, so November would be gone and LAG would return NULL
   - [ ] To make the query faster
   > WHERE is evaluated before window functions in the same SELECT.
<!-- /quiz -->
