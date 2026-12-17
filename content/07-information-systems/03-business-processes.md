---
title: Business processes and process mining
level: intermediate
minutes: 35
summary: What a business process is, drawing it with swimlanes and BPMN symbols, analysing and redesigning it, and process mining: reading how a process really runs from the event data systems leave behind.
---

## Work as a sequence of steps

A **business process** is a repeatable series of activities that turns an input into a result for someone: an order into a drink in the customer's hand, a purchase request into delivered beans, a job application into a new barista. Organisations are made of processes, and information systems exist to support them. An IS analyst who cannot describe the process cannot design the system.

## Drawing a process

Processes are drawn so that everyone can agree on what actually happens. The standard notation is **BPMN** (Business Process Model and Notation), whose core is small:

- **Events** (circles): what starts or ends the process, such as "customer arrives".
- **Activities** (rounded rectangles): the work, such as "make drink".
- **Gateways** (diamonds): decisions and branches, such as "paid by app?".
- **Flows** (arrows) connecting them, and **swimlanes** showing who does each activity: a role, a department or a system.

<!-- viz: process-flow -->

Start with the **as-is** process, the way it really runs today, from interviews and observation, not from the official manual. Then analyse it: where do things wait, where is data typed twice, where are hand-overs between people and systems, which steps add nothing for the customer? The **to-be** process removes those. The ordering redesign above cuts double entry and a paper hand-over, and gives the app team data for every step.

## Measuring a process

Processes are measured on a few dimensions:

- **Time**: cycle time from start to end, and waiting time between steps.
- **Cost**: effort and resources per case.
- **Quality**: errors, rework, cancellations.
- **Flexibility**: how well it copes with unusual cases.

Improvements trade these against each other: a faster process may cost more, a cheaper one may make more errors.

## Process mining

Every system that supports a process leaves an **event log**: which case (an order, a customer session), which activity, and when. **Process mining** reconstructs the real process from those logs: which paths cases actually take, how long each step takes, where cases loop back or stop. It often finds that the real process differs from the drawn one.

Kopi Kita's `events` table is such a log, with the customer as the case. `LEAD` pairs each event with the next one from the same customer, which gives the transitions between steps:

~~~sql run
WITH steps AS (
  SELECT customer_id,
         event_name,
         event_time,
         LEAD(event_name) OVER w AS next_event,
         LEAD(event_time) OVER w AS next_time
  FROM events
  WINDOW w AS (PARTITION BY customer_id ORDER BY event_time, event_id)
)
SELECT event_name, next_event, COUNT(*) AS times
FROM steps
WHERE next_event IS NOT NULL
GROUP BY event_name, next_event
ORDER BY times DESC
LIMIT 8;
~~~

Some transitions go "backwards" (a purchase followed by an app open): that is a new visit, not part of the same case. Real process mining tools define the case more carefully, here by splitting a customer's events into sessions when they are far apart in time.

<!-- exercise: step-times | Time between steps -->
Pair every event with the next event of the same customer (ordered by `event_time`, then `event_id`). Keep only pairs where the next event is a **different** step and comes **less than 30 minutes** later, so each pair belongs to one visit. Return `step` (written as `event_name || ' -> ' || next_event`), `times` and `avg_seconds`, the average time between the two events in seconds, rounded to a whole number. Sort by `times`, most first.

~~~sql starter
SELECT customer_id, event_name, event_time
FROM events
ORDER BY customer_id, event_time
LIMIT 20;
~~~

~~~sql solution
WITH steps AS (
  SELECT customer_id,
         event_name,
         event_time,
         LEAD(event_name) OVER w AS next_event,
         LEAD(event_time) OVER w AS next_time
  FROM events
  WINDOW w AS (PARTITION BY customer_id ORDER BY event_time, event_id)
)
SELECT event_name || ' -> ' || next_event AS step,
       COUNT(*) AS times,
       ROUND(AVG(date_diff('second', event_time, next_time))) AS avg_seconds
FROM steps
WHERE next_event IS NOT NULL
  AND next_event <> event_name
  AND date_diff('minute', event_time, next_time) < 30
GROUP BY step
ORDER BY times DESC;
~~~

<!-- hint: Start from the example: `LEAD` gives the next event and its time. -->
<!-- hint: Filter with `next_event <> event_name` and `date_diff('minute', event_time, next_time) < 30`, then group by the step text. -->
<!-- /exercise -->

Each step takes about two minutes, so time is not where customers are lost. The funnel from Level 1 showed the drop happens between viewing the menu and adding to the cart: customers decide not to buy rather than give up waiting. That points to the menu and the prices, not the speed of the app.

<!-- quiz -->
1. What does a swimlane show in a process diagram?
   - [x] Who (which role, department or system) performs each activity
   - [ ] How long each step takes
   - [ ] The cost of the process
   > Lanes make hand-overs between people and systems visible.
2. Why model the as-is process before designing the to-be?
   - [ ] It is required by BPMN
   - [x] Improvements must start from how work really happens, including the workarounds
   - [ ] The to-be process is always the same as the as-is
   > Designing from the official procedure misses the real problems.
3. What does process mining need?
   - [ ] Interviews with every employee
   - [x] An event log with a case id, an activity and a timestamp
   - [ ] A BPMN diagram
   > Systems leave these logs behind as a by-product of the work.
4. The average time between steps is about two minutes, yet half the visitors never add to the cart. What does that suggest?
   - [x] People decide not to buy, rather than give up because the app is slow
   - [ ] The app is too slow
   - [ ] The data is wrong
   > Combine time and conversion to find the real bottleneck.
<!-- /quiz -->
