---
title: Designing tables for applications
level: intermediate
minutes: 35
summary: Entities, relationships and keys, the anomalies a flat table invites, first, second and third normal form in plain words, and how to turn a feature request into a set of tables.
---

## From a request to tables

Kopi Kita wants a loyalty programme: members collect points, and members in higher tiers get a discount. Before writing any code, someone has to decide which tables hold this. That design, the **data model**, decides what questions can be answered later and which mistakes the database will prevent. It is shared work between information systems analysts, software developers and data engineers.

Start with the **entities**, the things the business talks about: customer, tier, point event. Then their **relationships**: a customer has at most one membership, a membership is in one tier, a member earns many point events. One-to-many relationships become a foreign key on the "many" side; many-to-many relationships need a table of their own in between, like `order_items` between orders and products.

## Why not one big table?

A single flat table with everything on each row looks simpler. It invites three **anomalies**:

<!-- viz: normal-forms -->

- **Update anomaly**: a fact stored on many rows (a product's price) has to be changed on all of them; miss one and the data contradicts itself.
- **Insert anomaly**: you cannot record a new product until someone orders it, because there is no row to put it on.
- **Delete anomaly**: deleting the last order of a store deletes the only record of where the store is.

## Normal forms in plain words

**Normalisation** removes these by storing each fact once. The first three normal forms cover almost every practical case:

1. **First normal form (1NF)**: every cell holds one value. No lists in a cell (`"Cold Brew, Croissant"`), no repeating columns (`product1`, `product2`, `product3`). One row per item instead.
2. **Second normal form (2NF)**: in a table whose key has several columns, every other column depends on the **whole** key. In `order_items` (key: order and product), `quantity` depends on both; the product's `name` depends on the product alone, so it belongs in `products`.
3. **Third normal form (3NF)**: no column depends on another non-key column. If `stores` held `city` and `city_population`, the population depends on the city, not the store: it belongs in a `cities` table.

A short way to remember it: every column describes the key, the whole key, and nothing but the key.

## Constraints are part of the design

A design is finished when the database can enforce it: primary keys, foreign keys, `NOT NULL`, `UNIQUE` and `CHECK`, as in the lesson on creating tables. Every rule you can express as a constraint is a bug that cannot happen.

~~~sql run
CREATE TABLE tiers (
  tier         VARCHAR PRIMARY KEY,
  min_points   INTEGER NOT NULL,
  discount_pct INTEGER NOT NULL CHECK (discount_pct BETWEEN 0 AND 30)
);
CREATE TABLE members (
  customer_id INTEGER PRIMARY KEY REFERENCES customers (customer_id),
  tier        VARCHAR NOT NULL REFERENCES tiers (tier),
  joined_on   DATE NOT NULL
);

INSERT INTO tiers VALUES ('bronze', 0, 0), ('silver', 100, 5), ('gold', 300, 10);
INSERT INTO members VALUES (1, 'gold', '2025-03-01'), (2, 'bronze', '2025-04-10');

SELECT m.customer_id, c.name, m.tier, t.discount_pct
FROM members AS m
JOIN customers AS c ON c.customer_id = m.customer_id
JOIN tiers     AS t ON t.tier = m.tier;
~~~

Try inserting a member with the tier `'platinum'`: the foreign key refuses it. In a flat design the typo would have been stored.

## When not to normalise

Normal forms are for systems that **write** a lot: apps, tills, booking systems. Analytical systems mostly **read**, and there the trade-off flips: fewer joins and easier queries matter more than storing each fact once. That is the dimensional model of the next lesson.

<!-- exercise: loyalty-model | Model the loyalty programme -->
Create the tables `tiers` (`tier` text as primary key, `discount_pct` whole number, not NULL) and `members` (`customer_id` as primary key referencing `customers`, `tier` referencing `tiers`, not NULL). Insert the tiers `bronze` (0%), `silver` (5%) and `gold` (10%). Make every customer whose `channel` is `'instagram'` a member in `bronze`. Then return `tier`, `discount_pct` and the number of `members` per tier, **including tiers with no members**, sorted by `discount_pct`.

~~~sql starter
CREATE TABLE tiers (
  tier VARCHAR PRIMARY KEY
);

SELECT * FROM tiers;
~~~

~~~sql solution
CREATE TABLE tiers (
  tier         VARCHAR PRIMARY KEY,
  discount_pct INTEGER NOT NULL
);
CREATE TABLE members (
  customer_id INTEGER PRIMARY KEY REFERENCES customers (customer_id),
  tier        VARCHAR NOT NULL REFERENCES tiers (tier)
);

INSERT INTO tiers VALUES ('bronze', 0), ('silver', 5), ('gold', 10);
INSERT INTO members
SELECT customer_id, 'bronze'
FROM customers
WHERE channel = 'instagram';

SELECT t.tier,
       t.discount_pct,
       COUNT(m.customer_id) AS members
FROM tiers AS t
LEFT JOIN members AS m ON m.tier = t.tier
GROUP BY t.tier, t.discount_pct
ORDER BY t.discount_pct;
~~~

<!-- hint: `INSERT INTO members SELECT customer_id, 'bronze' FROM customers WHERE channel = 'instagram'` fills the table from a query. -->
<!-- hint: Tiers without members must stay: start from `tiers` and `LEFT JOIN members`, counting `m.customer_id`. -->
<!-- /exercise -->

<!-- quiz -->
1. A table stores each store's city on every order row. A city is corrected on some rows but not others. What is this called?
   - [x] An update anomaly
   - [ ] An insert anomaly
   - [ ] A join
   > A fact stored many times can be changed in some places and not others.
2. Which table breaks first normal form?
   - [ ] One row per order item
   - [x] An orders table with a column holding "Cold Brew, Croissant"
   - [ ] A products table with a price column
   > 1NF requires one value per cell; lists belong in rows of their own table.
3. In `order_items` (key: order_id and product_id), where does the product's name belong?
   - [ ] In order_items, next to the quantity
   - [x] In products, because it depends only on the product, not on the whole key
   - [ ] In orders
   > That is second normal form: every column depends on the whole key.
4. Why are analytical tables often not fully normalised?
   - [x] They are read far more than written, so fewer joins matter more than storing each fact once
   - [ ] Analysts do not know the normal forms
   - [ ] Normalised tables cannot be queried
   > The best design depends on whether a system mostly writes or mostly reads.
<!-- /quiz -->
