---
title: Window function
summary: Menghitung atas baris-baris tetangga tanpa meringkasnya: OVER dan PARTITION BY, peringkat dengan ROW_NUMBER, RANK, dan DENSE_RANK, total berjalan dan rata-rata bergerak dengan frame, LAG dan LEAD untuk perubahan dari waktu ke waktu, serta QUALIFY.
---

## Agregat yang menyimpan setiap baris

`GROUP BY` menjawab "berapa per kota?" dengan mengubah baris-baris setiap kota menjadi satu. Sering kali kamu butuh kebalikannya: simpan setiap baris, lalu taruh di sebelahnya angka yang dihitung dari baris-baris terkait. "Berapa bagian toko ini dari pendapatan kotanya?", "apakah bulan ini lebih baik dari bulan lalu?", "mana pesanan pertama setiap pelanggan?". Inilah **window function**.

Window function adalah fungsi biasa yang diikuti `OVER (...)`, yang menjelaskan jendela baris yang dilihatnya:

~~~sql run
SELECT area,
       city,
       size_m2,
       SUM(size_m2) OVER ()                    AS total_m2,
       SUM(size_m2) OVER (PARTITION BY city)   AS city_m2,
       ROUND(100.0 * size_m2 / SUM(size_m2) OVER (PARTITION BY city), 1) AS pct_of_city
FROM stores
ORDER BY city, area;
~~~

- `OVER ()` adalah jendela atas seluruh hasil.
- `OVER (PARTITION BY city)` membuat satu jendela per kota, seperti grup di `GROUP BY`, tetapi barisnya tetap ada.

Window function berjalan setelah `WHERE`, `GROUP BY`, dan `HAVING`, bersamaan dengan `SELECT`. Jadi ia bisa bekerja pada hasil pengelompokan, dan begitulah kebanyakan window function sungguhan dipakai.

## Peringkat

Tiga fungsi memberi nomor pada baris setiap partisi sesuai urutan `ORDER BY` di dalam `OVER`:

| Fungsi | Nilai sama | Contoh untuk 300, 250, 250, 200 |
| --- | --- | --- |
| `ROW_NUMBER()` | selalu nomor berbeda | 1, 2, 3, 4 |
| `RANK()` | peringkat sama, lalu ada lompatan | 1, 2, 2, 4 |
| `DENSE_RANK()` | peringkat sama, tanpa lompatan | 1, 2, 2, 3 |

~~~sql run
WITH product_revenue AS (
  SELECT p.category,
         p.name,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM order_items AS i
  JOIN products AS p ON p.product_id = i.product_id
  JOIN orders   AS o ON o.order_id = i.order_id
  WHERE o.status = 'completed'
  GROUP BY p.category, p.name
)
SELECT category,
       name,
       revenue,
       ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, name) AS rank_in_category
FROM product_revenue
ORDER BY category, rank_in_category;
~~~

Untuk menyimpan hanya baris teratas per grup kamu tidak bisa memakai `WHERE rank_in_category = 1`, karena `WHERE` berjalan sebelum window dihitung. Bungkus query-nya di CTE lalu saring di luar, atau pakai `QUALIFY` milik DuckDB, yang langsung menyaring hasil window:

```sql
SELECT ...
FROM product_revenue
QUALIFY ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, name) = 1;
```

"N teratas per grup" adalah salah satu pertanyaan paling umum di analitik, dan inilah jawaban standarnya.

## Frame: total berjalan dan rata-rata bergerak

Dengan `ORDER BY` di dalam `OVER`, agregat dihitung atas sebuah **frame**: baris-baris dari suatu titik sampai baris saat ini. Secara bawaan frame-nya dari baris pertama sampai baris saat ini, yang menghasilkan total berjalan.

<!-- viz: window-frame -->

~~~sql run
WITH daily AS (
  SELECT ordered_at::DATE AS day,
         COUNT(*)         AS orders
  FROM orders
  WHERE ordered_at >= '2025-11-01' AND ordered_at < '2025-11-15'
  GROUP BY 1
)
SELECT day,
       orders,
       SUM(orders) OVER (ORDER BY day)  AS running_total,
       ROUND(AVG(orders) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 2) AS avg_7_rows
FROM daily
ORDER BY day;
~~~

`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` adalah frame berisi tujuh baris. Perhatikan bahwa ia menghitung **baris**: hari tanpa pesanan tidak punya baris di sini, jadi tujuh baris bisa mencakup lebih dari tujuh hari. Untuk jendela tujuh hari yang sebenarnya, pastikan dulu setiap hari punya baris, atau pakai `RANGE BETWEEN INTERVAL 6 DAY PRECEDING AND CURRENT ROW`.

## LAG dan LEAD: baris sebelum dan sesudah

`LAG(x)` mengembalikan `x` dari baris sebelumnya dalam urutan jendela, `LEAD(x)` dari baris berikutnya. Itu mengubah "bandingkan dengan bulan lalu" menjadi satu baris:

~~~sql run
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_at)::DATE AS month,
         SUM(i.quantity * i.unit_price) AS revenue
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY 1
)
SELECT month,
       revenue,
       LAG(revenue) OVER (ORDER BY month) AS previous,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month)) / LAG(revenue) OVER (ORDER BY month), 1) AS growth_pct
FROM monthly
ORDER BY month;
~~~

Bulan pertama tidak punya baris sebelumnya, jadi `LAG` memberi NULL, begitu pula setiap perhitungan yang memakainya.

<!-- exercise: top-per-category | Produk terbaik di setiap kategori -->
Untuk setiap kategori produk, kembalikan produk dengan pendapatan tertinggi dari pesanan selesai: `category`, `name`, dan `revenue`, diurutkan berdasarkan `category`. Pecahkan nilai yang sama dengan nama.

<!-- hint: Beri nomor produk di setiap kategori dengan `ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC, name)`. -->
<!-- hint: Simpan yang pertama dengan `QUALIFY ... = 1`, ditaruh setelah `FROM` dan sebelum `ORDER BY`. -->
<!-- /exercise -->

<!-- exercise: month-change | Perubahan dari bulan sebelumnya -->
Kembalikan `month`, `revenue`, dan `change`, yaitu pendapatan dikurangi pendapatan bulan sebelumnya, untuk setiap bulan secara berurutan. Pakai pesanan selesai saja.

<!-- hint: `LAG(revenue) OVER (ORDER BY month)` adalah pendapatan bulan lalu. -->
<!-- /exercise -->

<!-- exercise: first-orders | Tempat pelanggan baru memulai -->
**Pesanan pertama** seorang pelanggan adalah pesanannya dengan `ordered_at` paling awal (pakai `order_id` untuk memecah nilai sama). Hitung, per kota toko, berapa pelanggan yang melakukan pesanan pertamanya di sana. Kembalikan `city` dan `new_customers`, yang terbanyak lebih dulu, lalu berdasarkan kota.

<!-- hint: Di dalam CTE, simpan pesanan pertama setiap pelanggan: `QUALIFY ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at, order_id) = 1`. -->
<!-- hint: Lalu join `stores` dan hitung per kota. -->
<!-- /exercise -->

<!-- quiz -->
1. Apa perbedaan utama `SUM(x) OVER (PARTITION BY city)` dan `SUM(x) ... GROUP BY city`?
   - [x] Versi window menyimpan setiap baris dan menambahkan total kota ke masing-masing; GROUP BY mengembalikan satu baris per kota
   - [ ] Keduanya mengembalikan baris yang sama
   - [ ] Versi window tidak bisa digabung dengan kolom lain
   > Window menghitung lintas baris tanpa meringkasnya.
2. Pendapatan 300, 250, 250, 200. Apa hasil RANK()?
   - [ ] 1, 2, 3, 4
   - [x] 1, 2, 2, 4
   - [ ] 1, 2, 2, 3
   > RANK memberi peringkat sama untuk nilai sama lalu melompat; DENSE_RANK tidak melompat.
3. Kenapa `WHERE ROW_NUMBER() OVER (...) = 1` gagal?
   - [ ] ROW_NUMBER butuh PARTITION BY
   - [x] WHERE dievaluasi sebelum window function ada; pakai QUALIFY atau saring di query luar
   - [ ] = 1 harus ditulis IS 1
   > Window function dihitung bersama SELECT, setelah WHERE.
4. Apa hasil `LAG(revenue) OVER (ORDER BY month)` untuk bulan pertama?
   - [ ] 0
   - [x] NULL
   - [ ] Pendapatan bulan pertama
   > Tidak ada baris sebelumnya, jadi nilainya tidak diketahui.
5. Rata-rata bergerak memakai `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` pada baris harian, tetapi beberapa hari tidak punya pesanan dan tidak punya baris. Apa yang salah?
   - [x] Tujuh baris bisa mencakup lebih dari tujuh hari, jadi itu bukan rata-rata 7 hari
   - [ ] Tidak ada, ROWS selalu berarti hari
   - [ ] Frame-nya harus berisi baris FOLLOWING
   > ROWS menghitung baris. Isi hari yang hilang lebih dulu, atau pakai frame RANGE pada tanggal.
<!-- /quiz -->
