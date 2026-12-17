---
title: Personal data and privacy law
level: intermediate
minutes: 35
summary: What counts as personal data, the principles behind Indonesia's personal data protection law (UU PDP) and the GDPR, data subjects' rights and breach notification, and the technical tools: minimisation, pseudonymisation, aggregation and checking that groups are large enough to share.
---

## Personal data

**Personal data** is any information about an identified or identifiable person. Names, phone numbers and email addresses obviously; but also a customer id, a precise location history, or a combination such as "the only customer in Medan who signed up in June 2025", because it can be linked back to one person. Some categories are **specific** (sensitive) and need extra care: health, biometric and genetic data, criminal records, children's data, financial data.

Kopi Kita holds personal data in `customers` (names, cities), in `orders` (what a person bought, where and when) and in `events` (what they did in the app). Every analyst who queries those tables is processing personal data.

## The law

Indonesia's **Undang-Undang Pelindungan Data Pribadi** (UU PDP, Law No. 27 of 2022) has applied in full since October 2024. It follows the same model as the European Union's **GDPR**, and their principles are close:

- **Lawful basis and purpose**: process personal data only with a valid basis (consent, a contract, a legal obligation, among others) and for a stated, specific purpose. Data collected for loyalty points is not automatically available for any other use.
- **Minimisation**: collect and keep only what the purpose needs.
- **Accuracy**, and **limited retention**: delete or anonymise data when the purpose is fulfilled.
- **Security**: protect it against loss and unauthorised access.
- **Accountability**: be able to show that you comply.

People (**data subjects**) have rights: to be informed, to access their data, to correct it, to have it deleted, to withdraw consent, and to object to some processing. After a **breach**, UU PDP requires written notification to the people affected and to the authority within **3 × 24 hours**. Penalties include administrative fines and, for some violations, criminal sanctions. (This lesson explains principles; it is not legal advice for a specific case.)

## Privacy by design

For data teams the law turns into habits built into systems:

- **Minimise in queries and tables**: analysis of buying patterns rarely needs names or phone numbers. Leave them out of marts and exports.
- **Restrict access** to identifying columns to the roles that need them (next lesson).
- **Pseudonymise**: replace direct identifiers with codes, and keep the key that links codes to people separately and protected. Pseudonymised data is **still personal data** under both laws, because it can be linked back.
- **Anonymise** only when re-identification is no longer reasonably possible, usually by aggregating to groups that are large enough.

<!-- viz: pseudonymise -->

## Is a group large enough?

A table of counts can still identify people when a group is tiny: "1 customer in Medan who signed up in 2024" points to one person, and anything else reported about that group (their spend, their orders) is about them. A simple safeguard is a minimum group size, often 5 or 10, the idea behind **k-anonymity**: every combination of identifying attributes in a shared table must cover at least *k* people. Groups that are too small are merged or left out.

~~~sql run
SELECT city, year(signup_date) AS signup_year, COUNT(*) AS customers
FROM customers
GROUP BY city, signup_year
ORDER BY customers, city;
~~~

<!-- exercise: small-groups | Find the groups too small to share -->
A partner wants a table of customers per `city` and **signup month** (`strftime(signup_date, '%Y-%m')`). Before sharing, find how risky that is. Return one row with:

- `groups`: the number of city and month combinations,
- `small_groups`: how many of them have fewer than 5 customers,
- `customers_in_small_groups`: how many customers are in those small groups.

~~~sql starter
SELECT city, strftime(signup_date, '%Y-%m') AS signup_month, COUNT(*) AS customers
FROM customers
GROUP BY city, signup_month
ORDER BY customers;
~~~

~~~sql solution
WITH grouped AS (
  SELECT city, strftime(signup_date, '%Y-%m') AS signup_month, COUNT(*) AS customers
  FROM customers
  GROUP BY city, signup_month
)
SELECT COUNT(*) AS groups,
       COUNT(*) FILTER (WHERE customers < 5) AS small_groups,
       SUM(customers) FILTER (WHERE customers < 5) AS customers_in_small_groups
FROM grouped;
~~~

<!-- hint: Put the starter in a CTE, then count over its rows with `FILTER (WHERE customers < 5)`. -->
<!-- /exercise -->

Almost every group is small: a city and month table would expose nearly every customer. City and year, or region and quarter, are safer levels to share at.

<!-- quiz -->
1. Is a customer id with no name attached personal data?
   - [x] Yes, because it can be linked to an identifiable person
   - [ ] No, without a name it is anonymous
   - [ ] Only if it is a number
   > Identifiable is enough; the link does not have to be in the same table.
2. Loyalty data was collected to give points. Marketing wants to use it to profile customers for a partner. Which principle is at stake?
   - [ ] Accuracy
   - [x] Purpose limitation: the new purpose needs its own lawful basis
   - [ ] Retention
   > Data collected for one purpose cannot simply be reused for another.
3. How quickly does UU PDP require notification after a personal data breach?
   - [ ] Within 30 days
   - [x] Within 3 × 24 hours, in writing
   - [ ] Only if the press finds out
   > Prepare the process before a breach happens.
4. Names are replaced by codes, and the key is kept by IT. What is the data now?
   - [ ] Anonymous, so the law no longer applies
   - [x] Pseudonymised, and still personal data
   - [ ] Deleted
   > Pseudonymisation reduces risk, but the data can still be linked back.
<!-- /quiz -->
