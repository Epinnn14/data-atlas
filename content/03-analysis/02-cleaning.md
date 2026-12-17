---
title: Cleaning data with pandas
level: intermediate
minutes: 35
summary: Finding and handling missing values, removing duplicates, fixing types, cleaning text with the .str methods, and turning the cleaning into one function you can run again on next month's file.
---

## Most of the work is cleaning

Surveys of analysts keep finding the same thing: preparing data takes more time than analysing it. The export in `raw_customers.csv` is typical. Before trusting a single number from it, you have to find what is wrong:

~~~python run
import pandas as pd

raw = pd.read_csv("raw_customers.csv", dtype=str)
print(raw.head(8))
print()
print(raw.isna().sum())                       # missing values per column
print("duplicate rows:", raw.duplicated().sum())
print(raw["city"].value_counts())
~~~

`dtype=str` keeps every column as text, as it arrived; otherwise pandas would guess, and a phone number such as `0812...` would lose its leading zero.

## Missing values

`isna()` finds them; then there are three honest options, and the choice depends on the question:

- **Drop** the rows (`dropna`) when they are few and missing at random, and the column is essential for this analysis.
- **Fill** them (`fillna`) with a value that is clearly a value: `"unknown"` for a category, 0 only when missing really means zero.
- **Keep** them, and report how many there are. Often the right answer for analysis.

<!-- viz: missing-values -->

Never fill a missing number with the average just to make the column complete: it invents data, shrinks the spread and hides the problem.

Placeholders such as `"-"`, `"n/a"` or `""` are missing values in disguise. Turn them into real ones first: `df["phone"].replace({"-": None, "": None})`.

## Duplicates

`duplicated()` marks rows that repeat an earlier row exactly; `drop_duplicates()` removes them. Often a duplicate is not exact: the same customer twice with different spacing in the name. Decide what makes a row the same thing, usually its key, and pass it: `drop_duplicates(subset=["customer_id"])`.

## Text and types

The `.str` accessor applies a text function to every value of a column:

~~~python run
import pandas as pd

raw = pd.read_csv("raw_customers.csv", dtype=str)
city = raw["city"].str.strip().str.title().replace({"Jkt": "Jakarta"})
print(city.value_counts())
~~~

Types are fixed with `astype` for clean columns and the forgiving `pd.to_numeric(..., errors="coerce")` and `pd.to_datetime(..., errors="coerce")` for messy ones; `"coerce"` turns what cannot be converted into a missing value, like `TRY_CAST` in SQL. When dates come in two formats, parse each format and combine:

~~~python run
import pandas as pd

raw = pd.read_csv("raw_customers.csv", dtype=str)
iso = pd.to_datetime(raw["signup_date"], format="%Y-%m-%d", errors="coerce")
dmy = pd.to_datetime(raw["signup_date"], format="%d/%m/%Y", errors="coerce")
signup = iso.fillna(dmy)
print(signup.isna().sum(), "rows without a date")
print(signup.min(), signup.max())
~~~

## Make it a function

A cleaning you did once by hand will be needed again next month. Put every step in one function that takes the raw table and returns the clean one. It documents your decisions, and when the next export arrives, cleaning it is one line.

<!-- exercise: clean-customers | Clean the customer export -->
Write `clean_customers(raw)` that takes the raw export (all text) and returns a new DataFrame with:

- `customer_id` as integers, and **one row per customer** (drop repeated ids, keep the first),
- `city` with the spaces at the ends removed, written in title case (`"Surabaya"`), and `"jkt"` as `"Jakarta"`,
- `signup_date` as datetimes, from either `2025-03-14` or `14/03/2025`; missing stays missing,
- `phone` with `"-"` and empty values as missing, and `+62` at the start replaced by `0`.

Keep the `name` column as it is. The input must not be changed.

~~~python starter
import pandas as pd

def clean_customers(raw):
    df = raw.copy()
    df["city"] = df["city"].str.strip()
    return df

raw = pd.read_csv("raw_customers.csv", dtype=str)
print(clean_customers(raw).head())
~~~

~~~python solution
import pandas as pd

def clean_customers(raw):
    df = raw.copy()
    df["customer_id"] = df["customer_id"].astype(int)
    df = df.drop_duplicates(subset=["customer_id"], keep="first")
    df["city"] = df["city"].str.strip().str.title().replace({"Jkt": "Jakarta"})
    iso = pd.to_datetime(df["signup_date"], format="%Y-%m-%d", errors="coerce")
    dmy = pd.to_datetime(df["signup_date"], format="%d/%m/%Y", errors="coerce")
    df["signup_date"] = iso.fillna(dmy)
    phone = df["phone"].replace({"-": None, "": None})
    df["phone"] = phone.str.replace(r"^\+62", "0", regex=True)
    return df.reset_index(drop=True)

raw = pd.read_csv("raw_customers.csv", dtype=str)
print(clean_customers(raw).head())
~~~

~~~python tests
import pandas as pd

RAW = pd.read_csv("raw_customers.csv", dtype=str)

def test_one_row_per_customer():
    """one row per customer: 40 rows, integer ids"""
    df = clean_customers(RAW)
    assert len(df) == 40, f"{len(df)} rows"
    assert df["customer_id"].is_unique
    assert pd.api.types.is_integer_dtype(df["customer_id"]), str(df["customer_id"].dtype)

def test_cities():
    """five clean city names, jkt is Jakarta"""
    df = clean_customers(RAW)
    assert set(df["city"]) == {"Jakarta", "Surabaya", "Bandung", "Yogyakarta", "Medan"}, sorted(set(df["city"]))

def test_dates():
    """both date formats become datetimes"""
    df = clean_customers(RAW)
    assert pd.api.types.is_datetime64_any_dtype(df["signup_date"]), str(df["signup_date"].dtype)
    assert df["signup_date"].notna().sum() == 31, df["signup_date"].notna().sum()
    assert df["signup_date"].min() == pd.Timestamp("2024-06-27")

def test_phones():
    """placeholders are missing and +62 becomes 0"""
    df = clean_customers(RAW)
    known = df["phone"].dropna()
    assert not (known == "-").any(), "a '-' is still there"
    assert known.str.startswith("0").all(), known[~known.str.startswith("0")].tolist()

def test_input_untouched():
    """the raw table is not changed"""
    copy = RAW.copy()
    clean_customers(RAW)
    assert RAW.equals(copy)
~~~

<!-- hint: Work on `raw.copy()`. Convert the id with `astype(int)`, then `drop_duplicates(subset=["customer_id"])`. -->
<!-- hint: Cities: `.str.strip().str.title()` gives `"Jkt"` for jkt, so replace `"Jkt"` afterwards. -->
<!-- hint: Phones: `.replace({"-": None, "": None})`, then `.str.replace(r"^\+62", "0", regex=True)`. -->
<!-- /exercise -->

<!-- quiz -->
1. Why load a messy export with `dtype=str`?
   - [x] So pandas does not guess types and damage values, such as dropping the leading zero of a phone number
   - [ ] Text columns are faster
   - [ ] pandas cannot read numbers from CSV
   > Load as text, inspect, then convert each column on purpose.
2. A tenth of the order values are missing. Which is the worst choice?
   - [ ] Report the analysis on the known values and say how many are missing
   - [x] Fill them with the average so the column is complete
   - [ ] Find out why they are missing first
   > Filling with the mean invents data and makes the spread look smaller than it is.
3. What does `pd.to_datetime(s, errors="coerce")` do with `"31/02/2025"`?
   - [ ] Raises an error
   - [x] Returns NaT, a missing timestamp
   - [ ] Returns 3 March
   > coerce turns values that cannot be converted into missing ones, like TRY_CAST.
4. Why wrap the cleaning steps in a function?
   - [ ] pandas requires it
   - [x] The same cleaning can be run on the next export, and the function documents every decision
   - [ ] Functions make the data smaller
   > Cleaning is repeated work; code that can be rerun is the record of what was done.
<!-- /quiz -->
