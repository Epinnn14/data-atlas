"""Writes the sample data every lesson uses: Kopi Kita, a small chain of coffee shops.

Run with `python3 scripts/make-data.py`. The seed is fixed, so the files only change when this
script does. data/schema.sql creates the tables; the CSV files fill them.
"""
import csv
import random
from datetime import date, datetime, timedelta
from pathlib import Path

random.seed(2026)
OUT = Path(__file__).resolve().parent.parent / "data"
OUT.mkdir(exist_ok=True)

def write(name, header, rows):
    with open(OUT / f"{name}.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(header)
        w.writerows(rows)

stores = [
    (1, "Jakarta", "Kemang", date(2021, 3, 1), 120),
    (2, "Jakarta", "Sudirman", date(2022, 7, 15), 90),
    (3, "Bandung", "Dago", date(2022, 1, 10), 110),
    (4, "Surabaya", "Tunjungan", date(2023, 5, 20), 100),
    (5, "Yogyakarta", "Malioboro", date(2024, 2, 1), 70),
    (6, "Medan", "Kesawan", date(2025, 6, 1), 80),
]
write("stores", ["store_id", "city", "area", "opened_on", "size_m2"], stores)

products = [
    (1, "Espresso", "coffee", 22000), (2, "Americano", "coffee", 25000), (3, "Cafe Latte", "coffee", 32000),
    (4, "Cappuccino", "coffee", 32000), (5, "Es Kopi Susu Gula Aren", "coffee", 28000), (6, "Cold Brew", "coffee", 35000),
    (7, "Matcha Latte", "non-coffee", 34000), (8, "Chocolate", "non-coffee", 30000), (9, "Teh Tarik", "non-coffee", 24000),
    (10, "Croissant", "food", 26000), (11, "Banana Bread", "food", 24000), (12, "Roti Bakar", "food", 22000),
    (13, "Nasi Goreng", "food", 38000), (14, "Coffee Beans 250g", "retail", 95000),
]
write("products", ["product_id", "name", "category", "price"], products)

first = ["Ana", "Budi", "Citra", "Dewi", "Eko", "Fajar", "Gita", "Hadi", "Indah", "Joko", "Kartika", "Lukman", "Maya", "Nanda",
         "Oki", "Putri", "Rizky", "Sari", "Taufik", "Umar", "Vina", "Wulan", "Yusuf", "Zahra"]
last = ["Pratama", "Saputra", "Wijaya", "Lestari", "Hidayat", "Nugroho", "Kusuma", "Santoso", "Rahman", "Siregar"]
channels = ["instagram", "friend", "walk-in", "google", "tiktok"]
city_w = {"Jakarta": 40, "Bandung": 20, "Surabaya": 18, "Yogyakarta": 12, "Medan": 10}
customers = []
for cid in range(1, 121):
    name = f"{random.choice(first)} {random.choice(last)}"
    city = random.choices(list(city_w), weights=city_w.values())[0]
    signup = date(2024, 6, 1) + timedelta(days=random.randint(0, 540))
    channel = random.choice(channels) if random.random() > 0.08 else None
    customers.append((cid, name, city, signup, channel))
write("customers", ["customer_id", "name", "city", "signup_date", "channel"], customers)

store_by_city = {}
for s in stores:
    store_by_city.setdefault(s[1], []).append(s)
orders, items = [], []
oid = 1000
start = datetime(2025, 1, 1)
for _ in range(600):
    c = random.choice(customers)
    day = start + timedelta(days=random.randint(0, 364))
    if day.date() < c[3]:
        day = datetime.combine(c[3], datetime.min.time()) + timedelta(days=random.randint(0, 20))
        if day.year > 2025:
            continue
    options = [s for s in store_by_city[c[2]] if s[3] <= day.date()] or [stores[0]]
    store = random.choice(options)
    hour = random.choices(range(7, 22), weights=[6, 9, 8, 5, 4, 6, 5, 4, 5, 6, 5, 4, 3, 2, 1])[0]
    at = day.replace(hour=hour, minute=random.randint(0, 59), second=random.randint(0, 59))
    status = random.choices(["completed", "cancelled", "refunded"], weights=[90, 7, 3])[0]
    payment = random.choices(["qris", "ewallet", "card", "cash"], weights=[40, 25, 20, 15])[0]
    oid += 1
    orders.append((oid, c[0], store[0], at, status, payment))
    for p in random.sample(products, random.choices([1, 2, 3], weights=[50, 35, 15])[0]):
        qty = random.choices([1, 2, 3], weights=[75, 20, 5])[0]
        items.append((oid, p[0], qty, p[3]))
orders.sort(key=lambda o: o[3])
# number the orders in time order, as a till would
new_id = {o[0]: 1001 + i for i, o in enumerate(orders)}
orders = [(new_id[o[0]],) + o[1:] for o in orders]
items = sorted(((new_id[i[0]],) + i[1:] for i in items), key=lambda i: (i[0], i[1]))
write("orders", ["order_id", "customer_id", "store_id", "ordered_at", "status", "payment"],
      [(o[0], o[1], o[2], o[3].isoformat(sep=" "), o[4], o[5]) for o in orders])
write("order_items", ["order_id", "product_id", "quantity", "unit_price"], items)

# app events for funnels: not every visit gets to a purchase
events, eid = [], 0
steps = ["app_open", "view_menu", "add_to_cart", "checkout", "purchase"]
keep = [1.0, 0.8, 0.55, 0.8, 0.85]
for _ in range(700):
    c = random.choice(customers)
    t = datetime(2025, 10, 1) + timedelta(minutes=random.randint(0, 61 * 24 * 60))
    device = random.choice(["android", "ios", "web"])
    for step, p in zip(steps, keep):
        if random.random() > p:
            break
        eid += 1
        events.append((eid, c[0], t.isoformat(sep=" "), step, device))
        t += timedelta(seconds=random.randint(5, 240))
write("events", ["event_id", "customer_id", "event_time", "event_name", "device"], events)

# the same kind of export, before cleaning: the data cleaning lessons start from here
messy = []
for c in random.sample(customers, 40):
    city = random.choice([c[2], c[2].upper(), " " + c[2], c[2].lower() + " ", "jkt" if c[2] == "Jakarta" else c[2]])
    signup = random.choice([c[3].isoformat(), c[3].strftime("%d/%m/%Y"), ""])
    phone = random.choice(["0812" + str(random.randint(1000000, 9999999)), "+62812" + str(random.randint(1000000, 9999999)), "", "-"])
    messy.append((c[0], c[1], city, signup, phone))
messy += [messy[3], messy[10]]  # two duplicates
write("raw_customers", ["customer_id", "name", "city", "signup_date", "phone"], messy)
print("wrote", ", ".join(sorted(p.name for p in OUT.glob("*.csv"))), f"({len(orders)} orders, {len(items)} items, {len(events)} events)")
