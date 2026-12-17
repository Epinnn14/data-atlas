---
title: Subquery dan CTE
summary: Query di dalam query: satu nilai di dalam syarat, IN dan EXISTS, tabel turunan di FROM, dan klausa WITH (CTE) yang memecah pertanyaan sulit menjadi langkah-langkah bernama yang bisa diperiksa satu per satu.
---

## Query bisa memakai hasil query lain

Sebagian pertanyaan butuh jawaban lain lebih dulu. "Produk mana yang lebih mahal dari rata-rata produk?" butuh rata-ratanya dulu. SQL memungkinkan query pertama itu ditulis di dalam query kedua, di dalam kurung: sebuah **subquery**.

~~~sql run
SELECT name, price
FROM products
WHERE price > (SELECT AVG(price) FROM products)
ORDER BY price DESC, name;
~~~

Query di dalamnya mengembalikan tepat satu nilai (satu baris, satu kolom), jadi ia bisa berdiri di mana pun sebuah nilai bisa. Itu disebut **scalar subquery**. Jika ia mengembalikan beberapa baris, perbandingannya gagal.

## IN dan EXISTS

Subquery yang mengembalikan satu kolom dengan banyak baris bisa dipakai dengan `IN`:

~~~sql run
-- pelanggan yang pernah membayar tunai minimal sekali
SELECT customer_id, name
FROM customers
WHERE customer_id IN (SELECT customer_id FROM orders WHERE payment = 'cash')
ORDER BY customer_id
LIMIT 8;
~~~

`EXISTS` menanyakan apakah sebuah subquery mengembalikan baris sama sekali. Subquery-nya boleh merujuk baris luar (`c.customer_id`), yang menjadikannya subquery **berkorelasi**: secara konsep ia berjalan sekali per pelanggan.

~~~sql run
SELECT COUNT(*) AS cash_customers
FROM customers AS c
WHERE EXISTS (
  SELECT 1
  FROM orders AS o
  WHERE o.customer_id = c.customer_id
    AND o.payment = 'cash'
);
~~~

`NOT IN` punya jebakan: jika subquery mengembalikan NULL, `x NOT IN (...)` tidak pernah benar, karena alasan di pelajaran tentang menyaring. `NOT EXISTS` tidak punya masalah itu, jadi pilih itu untuk "baris tanpa pasangan" bila kolomnya bisa NULL.

## Query sebagai tabel: tabel turunan

Hasil sebuah query adalah tabel, jadi ia bisa berdiri di `FROM`. Begitulah cara mengagregatkan **dua kali**: pertama per pelanggan, lalu di atas para pelanggan.

~~~sql run
SELECT ROUND(AVG(total)) AS avg_spend_per_customer
FROM (
  SELECT o.customer_id,
         SUM(i.quantity * i.unit_price) AS total
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
) AS per_customer;
~~~

## WITH: beri nama setiap langkah

Kurung bersarang cepat menjadi sulit dibaca. **Common table expression** (CTE), ditulis dengan `WITH`, memberi nama setiap langkah dan menyusunnya sesuai urutan baca:

~~~sql run
WITH per_customer AS (
  SELECT o.customer_id,
         SUM(i.quantity * i.unit_price) AS total
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
),
spenders AS (
  SELECT *
  FROM per_customer
  WHERE total > 500000
)
SELECT c.name, c.city, s.total
FROM spenders AS s
JOIN customers AS c ON c.customer_id = s.customer_id
ORDER BY s.total DESC, c.name;
~~~

Setiap CTE seperti view sementara yang hanya ada untuk query ini, dan langkah berikutnya boleh memakai langkah sebelumnya. Begitulah analis menulis query panjang tanpa tersesat: bangun satu langkah, jalankan, periksa angkanya, lalu tambahkan langkah berikutnya. Saat hasil terlihat salah, pilih dari langkah perantara untuk melihat di mana salahnya.

<!-- viz: query-order -->

Di dalam setiap langkah, urutan evaluasinya sama seperti query mana pun. Berpikir per langkah juga menyelesaikan masalah fan-out dari pelajaran join: agregatkan setiap tabel di grain-nya sendiri dalam CTE-nya sendiri, lalu join hasil-hasil yang kecil itu.

<!-- exercise: above-average | Di atas harga rata-rata -->
Kembalikan `name` dan `price` produk yang **lebih mahal dari harga rata-rata semua produk**. Urutkan berdasarkan `price` dari besar ke kecil, lalu `name`.

<!-- hint: Ganti angka tetapnya dengan scalar subquery: `(SELECT AVG(price) FROM products)`. -->
<!-- /exercise -->

<!-- exercise: spend-summary | Berapa belanja seorang pelanggan? -->
Dengan CTE bernama `per_customer` yang berisi total belanja setiap pelanggan pada pesanan selesai, kembalikan satu baris dengan tiga kolom:

- `customers`: berapa pelanggan yang pernah berbelanja,
- `avg_spend`: rata-rata totalnya, dibulatkan ke bilangan bulat,
- `top_spend`: total terbesar.

<!-- hint: CTE-nya sudah jadi. Hanya SELECT terakhir yang berubah: agregatkan di atas `per_customer`. -->
<!-- /exercise -->

<!-- exercise: best-month | Bulan terbaik -->
Bulan apa di tahun 2025 yang pendapatannya dari pesanan selesai paling tinggi? Kembalikan satu baris berisi `month` (hari pertama bulan itu, sebagai `DATE`) dan `revenue`.

`date_trunc('month', ordered_at)` memberi saat pertama bulan itu; tambahkan `::DATE` untuk mengubahnya menjadi tanggal.

<!-- hint: Di dalam CTE, join `order_items`, simpan pesanan selesai, dan kelompokkan per bulan. `GROUP BY 1` berarti "berdasarkan kolom pertama". -->
<!-- hint: Lalu urutkan bulan-bulannya berdasarkan pendapatan dan simpan yang pertama. -->
<!-- /exercise -->

<!-- quiz -->
1. Kapan sebuah subquery bisa berdiri di tempat satu nilai, seperti di `price > (...)`?
   - [x] Ketika mengembalikan tepat satu baris dan satu kolom
   - [ ] Selalu
   - [ ] Hanya ketika memakai GROUP BY
   > Scalar subquery harus menghasilkan satu nilai; lebih banyak baris membuat perbandingannya gagal.
2. Kenapa `NOT EXISTS` sering lebih aman daripada `NOT IN` untuk pertanyaan "tanpa pasangan"?
   - [ ] NOT EXISTS selalu lebih cepat
   - [x] Jika subquery mengembalikan NULL, NOT IN tidak pernah benar, sedangkan NOT EXISTS tidak terpengaruh
   - [ ] NOT IN bukan SQL standar
   > x NOT IN (1, NULL) bernilai NULL, jadi barisnya dibuang. NOT EXISTS hanya memeriksa apakah ada baris.
3. Apa alasan utama menulis CTE alih-alih subquery bersarang?
   - [ ] CTE disimpan permanen di database
   - [x] Setiap langkah mendapat nama dan dibaca dari atas ke bawah, jadi bisa diperiksa satu per satu
   - [ ] Subquery tidak bisa berisi join
   > CTE hanya ada untuk query itu; nilainya adalah keterbacaan dan pemeriksaan per langkah.
4. Kamu butuh rata-rata belanja per pelanggan. Kenapa dua tingkat agregasi?
   - [x] Pertama jumlahkan pesanan setiap pelanggan, lalu rata-ratakan jumlah itu; merata-ratakan baris pesanan langsung memberi rata-rata baris, bukan rata-rata pelanggan
   - [ ] SQL tidak bisa merata-ratakan sebuah jumlah dalam satu tingkat, tetapi jawabannya akan sama
   - [ ] Untuk membuang NULL
   > Grain rata-ratanya harus pelanggan, jadi datanya harus dibawa ke grain itu dulu.
<!-- /quiz -->
