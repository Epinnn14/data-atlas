---
title: Systems analysis and design
level: intermediate
minutes: 40
summary: The system development life cycle, waterfall and agile approaches, gathering requirements, functional and non-functional requirements, user stories with acceptance criteria, and moving from a requirement to data flows, an entity-relationship design and working tables.
---

## The life cycle of a system

Every information system goes through the same activities, whatever the method: **plan** (why build it, is it worth it), **analyse** (what must it do), **design** (how will it do it), **build**, **test**, **deploy**, and then **maintain** for years. That is the **system development life cycle** (SDLC). Methods differ in how they order and repeat these activities.

<!-- viz: sdlc -->

Most organisations today work iteratively (Scrum, Kanban) for products that keep changing, and keep more upfront analysis and design for systems where mistakes are expensive: payments, regulation, integration with an ERP. Either way, the analyst's work is the same: understand the need precisely, and write it down so that builders, testers and users agree.

## Requirements

**Requirements** describe what the system must do and how well. They are gathered from interviews, workshops, observing the work, existing documents and data, and prototypes users can react to.

- **Functional requirements** say what the system does: "a customer can reserve a table for up to 10 people at one store".
- **Non-functional requirements** say how well: performance ("the menu loads in under two seconds"), security, availability, usability, privacy, and the laws it must follow.

Good requirements are specific, testable and traced back to a business goal. "The app should be fast" is not testable; "95% of menu loads under two seconds on 4G" is.

## User stories

Agile teams write requirements as **user stories**, short and from the user's point of view:

> As a **customer**, I want to **reserve a table for my group**, so that **we do not have to wait when we arrive**.

Each story gets **acceptance criteria**, the conditions under which it is done:

- A reservation has a store, a date and time, and a party size from 1 to 10.
- A customer can cancel up to one hour before.
- The store manager sees the day's reservations, sorted by time.

Acceptance criteria are where analysis meets testing: each one becomes a test.

## From requirements to models

Two classic models bridge requirements and a working system:

- A **data flow diagram** (DFD) shows how data moves between external parties (customer, store), processes (make reservation, cancel) and data stores (reservations), without saying how it is programmed.
- An **entity-relationship diagram** (ERD) designs the data: entities, their attributes and keys, and the relationships between them, which become tables, as in the normalisation lesson.

For the reservation story, the ERD needs one new entity, **reservation**, related to one store and one customer, with the rules from the acceptance criteria as constraints:

~~~sql run
CREATE TABLE reservations (
  reservation_id INTEGER PRIMARY KEY,
  store_id       INTEGER NOT NULL REFERENCES stores (store_id),
  customer_id    INTEGER NOT NULL REFERENCES customers (customer_id),
  reserved_for   TIMESTAMP NOT NULL,
  party_size     INTEGER NOT NULL CHECK (party_size BETWEEN 1 AND 10),
  status         VARCHAR NOT NULL CHECK (status IN ('booked', 'cancelled', 'seated'))
);

INSERT INTO reservations VALUES
  (1, 1, 12, '2026-01-10 10:00', 4, 'booked'),
  (2, 1, 40, '2026-01-10 09:00', 2, 'cancelled'),
  (3, 3, 7,  '2026-01-10 15:30', 6, 'booked');

SELECT * FROM reservations ORDER BY reserved_for;
~~~

Try a party of 12: the `CHECK` constraint enforces the acceptance criterion in the database itself, whatever app writes to it.

<!-- exercise: reservations | The manager's reservation list -->
Create the `reservations` table from the lesson and insert these reservations:

| reservation_id | store_id | customer_id | reserved_for | party_size | status |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 12 | 2026-01-10 10:00 | 4 | booked |
| 2 | 1 | 40 | 2026-01-10 09:00 | 2 | cancelled |
| 3 | 3 | 7 | 2026-01-10 15:30 | 6 | booked |
| 4 | 1 | 55 | 2026-01-10 08:30 | 3 | booked |

Then implement the third acceptance criterion: for the **Kemang** store on **10 January 2026**, return the reservations that are not cancelled, with `reserved_for`, `customer_name` (from `customers`) and `party_size`, sorted by time.

~~~sql starter
CREATE TABLE reservations (
  reservation_id INTEGER PRIMARY KEY,
  store_id       INTEGER NOT NULL REFERENCES stores (store_id),
  customer_id    INTEGER NOT NULL REFERENCES customers (customer_id),
  reserved_for   TIMESTAMP NOT NULL,
  party_size     INTEGER NOT NULL CHECK (party_size BETWEEN 1 AND 10),
  status         VARCHAR NOT NULL CHECK (status IN ('booked', 'cancelled', 'seated'))
);

SELECT * FROM reservations;
~~~

~~~sql solution
CREATE TABLE reservations (
  reservation_id INTEGER PRIMARY KEY,
  store_id       INTEGER NOT NULL REFERENCES stores (store_id),
  customer_id    INTEGER NOT NULL REFERENCES customers (customer_id),
  reserved_for   TIMESTAMP NOT NULL,
  party_size     INTEGER NOT NULL CHECK (party_size BETWEEN 1 AND 10),
  status         VARCHAR NOT NULL CHECK (status IN ('booked', 'cancelled', 'seated'))
);

INSERT INTO reservations VALUES
  (1, 1, 12, '2026-01-10 10:00', 4, 'booked'),
  (2, 1, 40, '2026-01-10 09:00', 2, 'cancelled'),
  (3, 3, 7,  '2026-01-10 15:30', 6, 'booked'),
  (4, 1, 55, '2026-01-10 08:30', 3, 'booked');

SELECT r.reserved_for, c.name AS customer_name, r.party_size
FROM reservations AS r
JOIN stores    AS s ON s.store_id = r.store_id
JOIN customers AS c ON c.customer_id = r.customer_id
WHERE s.area = 'Kemang'
  AND r.reserved_for >= '2026-01-10' AND r.reserved_for < '2026-01-11'
  AND r.status <> 'cancelled'
ORDER BY r.reserved_for;
~~~

<!-- hint: Insert the four rows with one `INSERT INTO reservations VALUES (...), (...)`. -->
<!-- hint: Join `stores` to filter on the area and `customers` for the name; leave out the cancelled ones. -->
<!-- /exercise -->

<!-- quiz -->
1. Which is a non-functional requirement?
   - [ ] A customer can cancel a reservation
   - [x] 95% of menu loads finish within two seconds on 4G
   - [ ] The manager sees today's reservations
   > Non-functional requirements describe qualities such as speed, security and availability.
2. What makes "the app should be easy to use" a weak requirement?
   - [x] It cannot be tested as written
   - [ ] It is non-functional
   - [ ] It is too short
   > Rewrite it measurably, for example as a task completion rate in a usability test.
3. What are acceptance criteria for?
   - [ ] Estimating the cost
   - [x] Stating when a user story is done, so each can become a test
   - [ ] Choosing the programming language
   > They connect analysis to testing.
4. How can the rule "party size from 1 to 10" be enforced for every app that writes reservations?
   - [ ] By checking it in the user interface only
   - [x] By a CHECK constraint on the table
   - [ ] By a report that lists violations each month
   > A constraint in the database applies to every writer, whatever its code.
<!-- /quiz -->
