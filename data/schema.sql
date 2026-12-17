-- Kopi Kita: the sample data of every lesson. Each run starts from a fresh copy of these tables.
CREATE TABLE stores (
  store_id   INTEGER PRIMARY KEY,
  city       VARCHAR NOT NULL,
  area       VARCHAR NOT NULL,
  opened_on  DATE NOT NULL,
  size_m2    INTEGER
);
CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  name        VARCHAR NOT NULL,
  city        VARCHAR NOT NULL,
  signup_date DATE NOT NULL,
  channel     VARCHAR            -- how they found us; NULL when unknown
);
CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  name       VARCHAR NOT NULL,
  category   VARCHAR NOT NULL,
  price      INTEGER NOT NULL    -- rupiah
);
CREATE TABLE orders (
  order_id    INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers (customer_id),
  store_id    INTEGER NOT NULL REFERENCES stores (store_id),
  ordered_at  TIMESTAMP NOT NULL,
  status      VARCHAR NOT NULL,  -- completed, cancelled or refunded
  payment     VARCHAR NOT NULL   -- qris, ewallet, card or cash
);
CREATE TABLE order_items (
  order_id   INTEGER NOT NULL REFERENCES orders (order_id),
  product_id INTEGER NOT NULL REFERENCES products (product_id),
  quantity   INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,
  PRIMARY KEY (order_id, product_id)
);
CREATE TABLE events (
  event_id    INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  event_time  TIMESTAMP NOT NULL,
  event_name  VARCHAR NOT NULL,  -- app_open, view_menu, add_to_cart, checkout, purchase
  device      VARCHAR NOT NULL
);
-- an export before cleaning: everything is text, as it arrived
CREATE TABLE raw_customers (
  customer_id VARCHAR,
  name        VARCHAR,
  city        VARCHAR,
  signup_date VARCHAR,
  phone       VARCHAR
);
