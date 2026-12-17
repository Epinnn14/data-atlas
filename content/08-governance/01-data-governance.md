---
title: Data governance, metadata and lineage
level: intermediate
minutes: 30
summary: Who decides about data and who takes care of it, policies and standards, metadata and data catalogues, lineage from source to report, and reading a database's own metadata with SQL.
---

## Data needs owners

As an organisation's data grows, questions appear that no single team can answer: who may see customer phone numbers? Which revenue definition is the official one? Who fixes the store list when two systems disagree? Who decides to delete data from 2019? **Data governance** is the set of roles, rules and processes that answers them, so that data is trustworthy, secure and used well.

The usual roles:

- A **data owner**, a business leader accountable for a domain (customer data, financial data), who decides who gets access and what the data must be fit for.
- **Data stewards**, who look after the data day to day: definitions, quality issues, the catalogue entries.
- **Data custodians**, usually IT and data engineering, who store, secure and move the data as the rules require.
- Often a **data governance council** that sets the policies across domains.

## Policies and standards

Governance is written down as **policies** (what must be true: customer data is classified as confidential) and **standards** (how: names of tables, the date format, the official definition of an active customer, how long each kind of data is kept). Frameworks such as DAMA-DMBOK describe the areas a programme should cover: data quality, metadata, security, master data, architecture, and more.

Good governance is light where it can be and strict where it must be. Bureaucracy that makes every request take a month only drives people to copy data into spreadsheets, which is the opposite of control.

## Metadata and catalogues

**Metadata** is data about data. Three kinds matter:

- **Technical**: tables, columns, types, keys, sizes, when each was last loaded.
- **Business**: what a table means, the definition of each measure, who owns it, how sensitive it is.
- **Operational**: lineage, quality test results, who used it.

A **data catalogue** (DataHub, OpenMetadata, Atlan, Collibra, or a cloud provider's own) collects this in one searchable place, so an analyst can find the right table and trust it without asking around. Databases keep their own technical metadata, readable with SQL through `information_schema`:

~~~sql run
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_catalog = current_database()
  AND table_name = 'orders'
ORDER BY ordinal_position;
~~~

## Lineage

**Lineage** records where each dataset comes from and what is built from it, down to individual columns in good tools. It answers two everyday questions: "this dashboard is wrong, where could the error come from?" (look upstream) and "can I change this column?" (look downstream at everything that would break).

<!-- viz: lineage -->

Tools build lineage automatically by reading SQL and pipeline code, which is one more reason to keep transformations in code (dbt, orchestrated pipelines) rather than in hand-edited spreadsheets.

<!-- exercise: table-inventory | A table inventory from metadata -->
From `information_schema.columns`, return one row per table of the current database with `table_name`, `columns` (how many columns it has) and `text_columns` (how many of them have the type `VARCHAR`), sorted by `table_name`.

~~~sql starter
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_catalog = current_database();
~~~

~~~sql solution
SELECT table_name,
       COUNT(*) AS columns,
       COUNT(*) FILTER (WHERE data_type = 'VARCHAR') AS text_columns
FROM information_schema.columns
WHERE table_catalog = current_database()
GROUP BY table_name
ORDER BY table_name;
~~~

<!-- hint: Group by `table_name`; `COUNT(*) FILTER (WHERE data_type = 'VARCHAR')` counts the text columns. -->
<!-- /exercise -->

<!-- quiz -->
1. Who is accountable for deciding who may access customer data?
   - [x] The data owner for the customer domain
   - [ ] Whoever built the database
   - [ ] Every analyst for their own work
   > Owners are business leaders accountable for a data domain; custodians implement their decisions.
2. Which is business metadata?
   - [ ] The type of the column ordered_at
   - [x] The official definition of an active customer, and who owns it
   - [ ] The size of the orders table
   > Business metadata explains meaning and responsibility.
3. A column is about to be renamed. What tells you what would break?
   - [ ] The column's data type
   - [x] Downstream lineage from that column
   - [ ] The number of rows
   > Lineage shows every model, report and dashboard built on it.
4. Why can heavy-handed governance reduce control over data?
   - [ ] It deletes data
   - [x] Slow approvals push people to copy data into ungoverned spreadsheets
   - [ ] Policies are not allowed to cover data quality
   > Governance works when following it is easier than working around it.
<!-- /quiz -->
