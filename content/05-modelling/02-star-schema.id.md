---
title: Pemodelan dimensional dan star schema
summary: Fakta dan dimensi, memilih grain tabel fakta, star schema yang menjadi dasar kebanyakan warehouse dan alat BI, dimensi tanggal dan kenapa penting, serta surrogate key.
---

## Model untuk dibaca

Tabel aplikasi dinormalisasi supaya menulis aman. Analis kebanyakan membaca, dan bentuk pertanyaannya selalu sama: beberapa **angka** (pendapatan, kuantitas), dipotong menurut beberapa **deskripsi** (tanggal, toko, produk, pelanggan). **Pemodelan dimensional**, pendekatan yang dipopulerkan Ralph Kimball, mengatur warehouse tepat di sekitar bentuk itu.

- **Tabel fakta** mencatat kejadian bisnis pada grain yang dipilih, dengan angka-angka (measure) tentangnya dan key ke dimensi. `fact_sales`: satu baris per baris pesanan.
- **Tabel dimensi** menyimpan atribut deskriptif yang kamu pakai untuk mengelompokkan dan menyaring, sering tidak dinormalisasi demi kemudahan: `dim_store` berisi area, kota, dan tanggal buka sekaligus.

<!-- viz: star-schema -->

Jika digambar, tabel fakta berada di tengah dengan dimensi di sekelilingnya: sebuah **star schema**. Setiap laporan adalah tabel fakta yang di-join dengan beberapa dimensi, dan alat BI memahaminya secara langsung.

## Pilih grain lebih dulu

**Grain** menyatakan apa arti satu baris tabel fakta. Inilah keputusan rancangan yang paling penting, dan dibuat sebelum memilih kolom apa pun: "satu baris per produk per pesanan selesai". Setiap measure harus benar pada grain itu. Mencampur grain (ongkos kirim per pesanan di setiap baris pesanan) mengembalikan masalah fan-out dari pelajaran join. Ketika dua proses punya grain berbeda, keduanya mendapat dua tabel fakta: `fact_sales` per baris, `fact_app_events` per ketukan.

Semakin halus grain-nya, semakin banyak pertanyaan yang bisa dijawab tabel itu; ringkasan harian tidak bisa memberi tahu jam mana yang paling ramai. Simpan grain paling halus yang sanggup kamu tanggung dan ringkas di view.

## Dimensi tanggal

Tabel `dim_date` punya satu baris per hari kalender, dengan kolom untuk semua yang dipakai orang untuk mengelompokkan: bulan, kuartal, hari, hari libur, minggu gajian, tahun fiskal. Kelihatannya berlebihan, karena tanggal bisa dihitung, tetapi ia melakukan dua hal yang tidak bisa dilakukan fungsi:

- Ia menyimpan **pengetahuan bisnis**: hari mana yang libur nasional di Indonesia, minggu mana promosi berjalan.
- Ia berisi **setiap** hari, termasuk hari tanpa penjualan. Rata-rata per hari yang dihitung dari tabel fakta saja diam-diam melewatkan hari-hari nol.

~~~sql run
CREATE TABLE dim_date AS
SELECT CAST(strftime(d, '%Y%m%d') AS INTEGER) AS date_key,
       d::DATE            AS date,
       month(d)           AS month_number,
       dayname(d)         AS weekday,
       isodow(d)          AS weekday_number,
       isodow(d) >= 6     AS is_weekend
FROM range(DATE '2025-01-01', DATE '2026-01-01', INTERVAL 1 DAY) AS t(d);

SELECT COUNT(*) AS days, COUNT(*) FILTER (WHERE is_weekend) AS weekend_days
FROM dim_date;
~~~

Kopi Kita menjual sesuatu pada 278 dari 365 hari. Rata-rata atas hari-hari dengan penjualan menunjukkan seperti apa hari yang ada penjualannya; rata-rata atas semua hari kalender menunjukkan apa yang bisa diharapkan pada sebuah hari. Hanya dimensi tanggal yang memberi yang kedua.

## Surrogate key

Dimensi di warehouse biasanya mendapat key sendiri (`store_key`), bilangan bulat tanpa makna, alih-alih memakai ulang id aplikasi. Aplikasi bisa memakai ulang atau mengubah id-nya, dua sistem sumber bisa sama-sama punya pelanggan 17, dan slowly changing dimension di pelajaran berikutnya butuh beberapa baris untuk satu toko. Dimensi tanggal adalah pengecualian: `20250314` adalah key yang praktis dan mudah dibaca.

## Membangunnya dengan SQL

Dalam praktik, star dibangun oleh SQL yang berjalan setelah setiap pemuatan, dengan setiap tabel berupa `CREATE TABLE ... AS SELECT` atau view:

~~~sql run
CREATE TABLE fact_sales AS
SELECT CAST(strftime(o.ordered_at, '%Y%m%d') AS INTEGER) AS date_key,
       o.store_id,
       i.product_id,
       o.customer_id,
       i.quantity,
       i.quantity * i.unit_price AS revenue
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed';

SELECT p.category, SUM(f.revenue) AS revenue
FROM fact_sales AS f
JOIN products AS p ON p.product_id = f.product_id
GROUP BY p.category
ORDER BY revenue DESC;
~~~

Perhatikan apa yang diputuskan model ini: hanya pesanan selesai yang masuk `fact_sales`, jadi tidak ada yang di hilir bisa lupa menyaringnya.

<!-- exercise: weekday-average | Rata-rata pendapatan per hari, dengan jujur -->
Bangun `dim_date` untuk 2025 (seperti di pelajaran, minimal dengan `date_key`, `weekday`, dan `weekday_number`) dan `fact_sales` (seperti di pelajaran). Lalu kembalikan, per hari dalam seminggu, `weekday_number`, `weekday`, `calendar_days` (berapa hari seperti itu di 2025), dan `avg_revenue`: rata-rata pendapatan per hari **kalender**, dengan hari tanpa penjualan dihitung 0, dibulatkan ke bilangan bulat. Urutkan berdasarkan `weekday_number`.

<!-- hint: Mulai dari `dim_date` lalu `LEFT JOIN fact_sales`, supaya hari tanpa penjualan tetap ada, dan ubah pendapatan NULL-nya menjadi 0 dengan `COALESCE`. -->
<!-- hint: Pertama satu baris per hari (sebuah CTE), lalu rata-ratakan hari-hari itu per hari dalam seminggu. -->
<!-- /exercise -->

<!-- quiz -->
1. Apa itu grain sebuah tabel fakta?
   - [x] Apa yang diwakili satu baris, misalnya satu produk dalam satu pesanan selesai
   - [ ] Jumlah kolomnya
   - [ ] Seberapa sering tabel dimuat
   > Tentukan grain lebih dulu; setiap measure dan dimensi harus cocok dengannya.
2. Di mana tempat kota sebuah toko dalam star schema?
   - [ ] Di tabel fakta, di setiap baris
   - [x] Di dimensi toko
   - [ ] Di dimensi tanggal
   > Deskripsi tinggal di dimensi; fakta menyimpan key dan angka.
3. Kenapa menghitung rata-rata harian dari dimensi tanggal dan bukan dari tabel fakta saja?
   - [x] Dimensi tanggal punya setiap hari, jadi hari tanpa penjualan dihitung nol alih-alih hilang
   - [ ] Tabel fakta tidak punya tanggal
   - [ ] Lebih cepat
   > Merata-ratakan hanya hari dengan penjualan menjawab pertanyaan lain yang lebih manis.
4. Sebuah pesanan punya ongkos kirim per pesanan, dan tabel faktanya per baris pesanan. Apa masalahnya jika ongkos ditaruh di setiap baris?
   - [ ] Tidak ada
   - [x] Grain-nya tercampur: menjumlahkan ongkos atas baris-baris menghitungnya sekali per baris
   - [ ] Ongkos tidak bisa disimpan di warehouse
   > Grain berbeda tempatnya di tabel fakta berbeda, atau ongkosnya harus dibagi ke baris-barisnya.
<!-- /quiz -->
