---
title: Orchestration: scheduling pipelines
level: advanced
minutes: 35
summary: Pipelines as directed acyclic graphs of tasks, scheduling and dependencies, retries, alerts and backfills, what Airflow, Dagster and Prefect do, and computing a valid run order yourself.
---

## A cron job is not enough

The first pipeline is often a script run every night by a scheduler such as cron. It works until there are twenty scripts: the sales model must wait for the orders extract, the dashboard refresh must wait for the sales model, a failure at 2 a.m. must stop everything downstream and wake someone, and last Tuesday must be rerun after a bug fix. An **orchestrator** handles exactly this.

## Pipelines are graphs

Each step is a **task**; a task can depend on others. Together they form a **directed acyclic graph** (DAG): directed because dependencies have a direction, acyclic because a task can never depend, even indirectly, on itself.

<!-- viz: pipeline-dag -->

The orchestrator runs a task when all its upstream tasks have succeeded, runs independent tasks in parallel, and when a task fails, stops only what depends on it.

## What an orchestrator gives you

- **Schedules**: run daily at 02:00, hourly, or when a file arrives.
- **Retries**: try a failed task again a few times with a pause; many failures are a network hiccup.
- **Alerts**: tell a person when retries run out.
- **Backfills**: run the pipeline for past dates, for example after fixing a bug or adding a new table. This only works if each run processes **its own date**, passed in as a parameter, and is idempotent (the previous lesson).
- **History and logs**: which run did what, how long it took, where it failed.

**Apache Airflow** is the most widely used; DAGs are Python files. **Dagster** organises pipelines around the data assets they produce, and **Prefect** around Python functions. Cloud warehouses also have their own schedulers, and dbt jobs are often run by one of these.

A task in Airflow looks roughly like this (shown, not run here):

```python
with DAG("kopi_kita_daily", schedule="0 2 * * *", start_date=datetime(2025, 1, 1), catchup=True):
    extract = PythonOperator(task_id="extract_orders", python_callable=extract_orders)
    stage = SQLExecuteQueryOperator(task_id="stg_orders", sql="sql/stg_orders.sql")
    test = SQLExecuteQueryOperator(task_id="test_fact", sql="sql/test_fact.sql")
    extract >> stage >> test
```

`>>` declares the dependencies; `catchup=True` tells Airflow to backfill every day since the start date.

## Computing a run order

Behind the scenes, the orchestrator needs an order in which every task comes after its dependencies: a **topological order**. The classic method (Kahn's algorithm) repeatedly takes a task whose dependencies are all done:

~~~python run
deps = {
    "extract_orders": [], "extract_items": [], "stg_orders": ["extract_orders"],
    "stg_items": ["extract_items"], "fact_sales": ["stg_orders", "stg_items"], "dashboard": ["fact_sales"],
}
done, order = set(), []
while len(order) < len(deps):
    ready = sorted(t for t, d in deps.items() if t not in done and all(x in done for x in d))
    print("ready now:", ready)
    order.append(ready[0])
    done.add(ready[0])
print(order)
~~~

If at some point no task is ready but tasks remain, the remaining tasks depend on each other in a circle: the graph has a **cycle** and cannot be run. Orchestrators refuse such DAGs when they are loaded.

<!-- exercise: run-order | A topological order -->
Write `run_order(deps)` that takes a dictionary mapping each task to the list of tasks it depends on, and returns a list of all tasks where every task comes after all its dependencies. When several tasks are ready at the same time, take them in **alphabetical order**, one at a time. If the graph has a cycle, raise `ValueError`.

~~~python starter
def run_order(deps):
    return sorted(deps)

print(run_order({"b": ["a"], "a": [], "c": ["b"]}))
~~~

~~~python solution
def run_order(deps):
    done, order = set(), []
    while len(order) < len(deps):
        ready = sorted(t for t, d in deps.items() if t not in done and all(x in done for x in d))
        if not ready:
            raise ValueError("the graph has a cycle")
        order.append(ready[0])
        done.add(ready[0])
    return order

print(run_order({"b": ["a"], "a": [], "c": ["b"]}))
~~~

~~~python tests
def test_chain():
    """a chain runs in dependency order, not alphabetical order"""
    assert run_order({"a": ["c"], "b": [], "c": ["b"]}) == ["b", "c", "a"]

def test_pipeline():
    """the Kopi Kita pipeline"""
    deps = {"extract_orders": [], "extract_items": [], "stg_orders": ["extract_orders"],
            "stg_items": ["extract_items"], "fact_sales": ["stg_orders", "stg_items"], "dashboard": ["fact_sales"]}
    assert run_order(deps) == ["extract_items", "extract_orders", "stg_items", "stg_orders", "fact_sales", "dashboard"]

def test_cycle():
    """a cycle raises ValueError"""
    try:
        run_order({"a": ["b"], "b": ["a"]})
    except ValueError:
        return
    raise AssertionError("no ValueError for a cycle")
~~~

<!-- hint: Keep a set of finished tasks. In each round, list the unfinished tasks whose dependencies are all finished, sort them, and take the first. -->
<!-- hint: If that list is empty while tasks remain, there is a cycle. -->
<!-- /exercise -->

<!-- quiz -->
1. Why must a pipeline graph be acyclic?
   - [x] A cycle means some task waits, directly or indirectly, for itself, so there is no order in which to run it
   - [ ] Cycles make the graph harder to draw
   - [ ] Orchestrators cannot handle more than one dependency
   > With a cycle, no task in it can ever start.
2. The stg_orders task fails. What should the orchestrator do with stg_items, which does not depend on it?
   - [ ] Stop it too
   - [x] Run it as normal; only tasks downstream of the failure wait
   - [ ] Run it twice
   > A failure blocks its descendants, nothing else.
3. What makes a backfill possible?
   - [ ] Running the pipeline faster
   - [x] Each run processes the date it is given, and loads are idempotent
   - [ ] Deleting the warehouse first
   > Then any past date can be run, or rerun, without side effects.
4. A task fails because of a brief network error. What handles this without waking anyone?
   - [x] Automatic retries with a pause
   - [ ] A backfill
   - [ ] Removing the task
   > Alert a person only when the retries are used up.
<!-- /quiz -->
