---
title: SELECT, pengurutan, dan urutan query dijalankan
summary: Memilih dan menghitung kolom, memberi nama dengan alias, mengurutkan dengan ORDER BY, LIMIT dan DISTINCT, serta urutan database sebenarnya mengevaluasi sebuah query.
---

## Query adalah pertanyaan kepada tabel

Setiap query di kursus ini punya kerangka yang sama, begitu juga kebanyakan query sungguhan:

```sql
SELECT   kolom yang kamu mau
FROM     tabel asalnya
WHERE    baris mana yang disimpan
GROUP BY cara mengelompokkannya
HAVING   grup mana yang disimpan
ORDER BY cara mengurutkan hasil
LIMIT    berapa baris yang dikembalikan
```

Hanya `SELECT` yang wajib (dan `FROM` setiap kali kamu membaca tabel); sisanya ditambahkan bila pertanyaannya membutuhkan. Pelajaran ini membahas `SELECT`, `FROM`, `ORDER BY`, dan `LIMIT`. Kata kunci tidak peka huruf besar kecil, tetapi menulisnya dengan huruf kapital dan menaruh setiap klausa di barisnya sendiri membuat query jauh lebih mudah dibaca.

## Menghitung kolom

Kolom di `SELECT` tidak harus ada di tabel. Ia bisa berupa ekspresi apa pun: aritmetika, fungsi, nilai tetap. `AS` memberinya nama, yang disebut **alias**:

~~~sql run
SELECT order_id,
       product_id,
       quantity,
       unit_price,
       quantity * unit_price        AS line_total,
       quantity * unit_price * 0.11 AS vat_11_percent
FROM order_items
LIMIT 6;
~~~

Tanpa alias, database mengarang nama seperti `(quantity * unit_price)`, yang sulit dipakai nanti. Beri nama setiap kolom hasil hitungan.

## Mengurutkan

Baris di tabel **tidak punya urutan**. Database mengembalikannya dalam urutan apa pun yang paling cepat, dan itu bisa berubah dari satu run ke run berikutnya. Jika urutan penting, nyatakan dengan `ORDER BY`:

~~~sql run
SELECT name, category, price
FROM products
ORDER BY price DESC, name;
~~~

`DESC` mengurutkan dari besar ke kecil; `ASC` (bawaan) dari kecil ke besar. Kolom kedua, `name`, memecah nilai yang sama: Cafe Latte dan Cappuccino sama-sama 32 000, dan tanpa kolom itu urutan keduanya diserahkan pada kebetulan. Query yang urutannya penting harus mengurutkan dengan kolom yang cukup agar urutannya unik.

## LIMIT dan N teratas

`LIMIT n` menyimpan `n` baris pertama hasil. Bersama `ORDER BY` ia menjawab pertanyaan "N teratas"; tanpanya, kamu mendapat `n` baris sembarang, yang hanya cocok untuk melihat sekilas.

~~~sql run
SELECT order_id, ordered_at, status
FROM orders
ORDER BY ordered_at DESC
LIMIT 3;
~~~

## DISTINCT

`SELECT DISTINCT` membuang baris yang sama dari hasil. Ia berlaku untuk seluruh baris, jadi `SELECT DISTINCT city, channel` menyimpan setiap **pasangan** yang berbeda:

~~~sql run
SELECT DISTINCT city
FROM customers
ORDER BY city;
~~~

## Urutan query dijalankan

Kamu menulis `SELECT` lebih dulu, tetapi database mulai dari tempat lain. Secara konsep ia mengevaluasi klausa dengan urutan ini:

<!-- viz: query-order -->

`FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`.

Urutan ini menjelaskan aturan yang kalau tidak terasa sembarangan. `ORDER BY` bisa memakai alias dari `SELECT`, karena ia berjalan sesudahnya. `WHERE` tidak bisa (di kebanyakan database), karena ia berjalan sebelumnya. Ingat urutan ini; pelajaran berikutnya bergantung padanya.

<!-- exercise: top-five | Lima produk termahal -->
Kembalikan **nama dan harga** lima produk termahal, yang termahal lebih dulu. Jika dua produk berharga sama, urutkan berdasarkan nama.

<!-- hint: `ORDER BY price DESC` mengurutkan dari besar ke kecil; tambahkan `, name` untuk memecah nilai yang sama. -->
<!-- hint: `LIMIT 5` ditaruh paling akhir. -->
<!-- /exercise -->

<!-- exercise: line-totals | Nilai setiap baris pesanan -->
Untuk setiap baris `order_items`, kembalikan `order_id`, `product_id`, dan `line_total` (jumlah dikali harga satuan). Urutkan berdasarkan `line_total` dari besar ke kecil, lalu `order_id` dan `product_id`, dan simpan 10 baris pertama.

<!-- hint: Kolomnya adalah ekspresi dengan alias: `quantity * unit_price AS line_total`. -->
<!-- hint: `ORDER BY` boleh memakai alias, karena berjalan setelah `SELECT`. -->
<!-- /exercise -->

<!-- quiz -->
1. Kamu menjalankan `SELECT * FROM orders LIMIT 10` dua kali. Apakah kamu dijamin mendapat sepuluh baris yang sama?
   - [ ] Ya, tabel menyimpan baris sesuai urutan dimasukkan
   - [x] Tidak, tanpa ORDER BY urutannya tidak dijamin
   - [ ] Ya, LIMIT selalu mengambil baris paling lama
   > Tabel adalah himpunan baris tanpa urutan. Hanya ORDER BY yang menetapkannya.
2. Dengan urutan apa database mengevaluasi klausa-klausa ini?
   - [ ] SELECT, FROM, WHERE, ORDER BY
   - [x] FROM, WHERE, SELECT, ORDER BY
   - [ ] FROM, SELECT, WHERE, ORDER BY
   > Ia mulai dari tabel, menyaring baris, menghitung kolom output, lalu mengurutkan.
3. Kenapa `ORDER BY line_total` bisa memakai alias yang dibuat di SELECT?
   - [x] ORDER BY dievaluasi setelah SELECT, jadi alias-nya sudah ada
   - [ ] Alias bisa dipakai di mana saja dalam query
   - [ ] Karena line_total adalah kolom tabel
   > Alias yang sama di WHERE akan gagal di kebanyakan database, karena WHERE berjalan sebelum SELECT.
4. Apa hasil `SELECT DISTINCT city, channel FROM customers`?
   - [ ] Setiap kota yang berbeda, dan setiap channel yang berbeda, sebagai daftar terpisah
   - [x] Setiap kombinasi kota dan channel yang berbeda, masing-masing sekali
   - [ ] Jumlah kota yang berbeda
   > DISTINCT bekerja pada seluruh baris hasil.
5. Dua produk berharga sama. Apa yang membuat daftar 5 teratas bisa diulang dengan hasil sama?
   - [ ] Menambahkan LIMIT
   - [x] Kolom ORDER BY kedua yang memecah nilai sama, misalnya nama
   - [ ] Memakai DISTINCT
   > Saat nilainya sama, database bisa mengembalikannya dalam urutan mana pun kecuali kamu menambahkan pemecah.
<!-- /quiz -->
