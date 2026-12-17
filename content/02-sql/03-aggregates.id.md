---
title: Menghitung dan menjumlah dengan GROUP BY
summary: Fungsi agregat (COUNT, SUM, AVG, MIN, MAX), pengaruh NULL terhadapnya, GROUP BY untuk satu baris per grup, HAVING untuk menyaring grup, dan FILTER untuk beberapa hitungan sekaligus.
---

## Agregat mengubah banyak baris menjadi satu

**Fungsi agregat** membaca seluruh kolom dan mengembalikan satu nilai:

| Fungsi | Mengembalikan |
| --- | --- |
| `COUNT(*)` | jumlah baris |
| `COUNT(kol)` | jumlah baris yang `kol`-nya tidak NULL |
| `COUNT(DISTINCT kol)` | jumlah nilai non-NULL yang berbeda |
| `SUM(kol)`, `AVG(kol)` | total dan rata-rata, mengabaikan NULL |
| `MIN(kol)`, `MAX(kol)` | nilai terkecil dan terbesar |

~~~sql run
SELECT COUNT(*)            AS customers,
       COUNT(channel)      AS with_channel,
       COUNT(DISTINCT city) AS cities,
       MIN(signup_date)    AS first_signup,
       MAX(signup_date)    AS last_signup
FROM customers;
~~~

`COUNT(*)` dan `COUNT(channel)` berbeda tepat sebanyak pelanggan yang channel-nya NULL. Semua agregat selain `COUNT(*)` melewati NULL, yang biasanya memang diinginkan, tetapi sadarilah: `AVG` dari kolom dengan nilai hilang adalah rata-rata nilai yang diketahui saja.

## GROUP BY: satu baris per grup

Pertanyaan seperti "berapa pesanan per status?" butuh satu angka **per grup**. `GROUP BY` memilah baris ke dalam grup dengan nilai yang sama, lalu agregat dihitung per grup:

<!-- viz: group-by -->

~~~sql run
SELECT status,
       COUNT(*) AS orders
FROM orders
GROUP BY status
ORDER BY orders DESC;
~~~

Aturan yang mengikutinya: setiap kolom di `SELECT` harus ada di `GROUP BY` atau berada di dalam agregat. Menulis `SELECT status, payment, COUNT(*) ... GROUP BY status` gagal, karena satu baris per status tidak bisa menampilkan banyak pembayaran berbeda di grup itu. Kelompokkan dengan keduanya, atau agregatkan kolom kedua.

Kamu bisa mengelompokkan dengan beberapa kolom dan dengan ekspresi. DuckDB juga menerima `GROUP BY ALL`, yang mengelompokkan dengan setiap kolom di `SELECT` yang bukan agregat; praktis, tetapi database lain mungkin tidak punya.

~~~sql run
SELECT status,
       payment,
       COUNT(*) AS orders
FROM orders
GROUP BY status, payment
ORDER BY status, orders DESC;
~~~

## WHERE sebelum, HAVING sesudah

`WHERE` menyaring **baris** sebelum dikelompokkan; `HAVING` menyaring **grup** setelah agregat dihitung. Jadi syarat tentang total tempatnya di `HAVING`:

~~~sql run
-- metode pembayaran dengan minimal 100 pesanan selesai
SELECT payment,
       COUNT(*) AS orders
FROM orders
WHERE status = 'completed'
GROUP BY payment
HAVING COUNT(*) >= 100
ORDER BY orders DESC;
~~~

Bacalah sesuai urutan evaluasi: ambil `orders`, simpan yang selesai, kelompokkan per pembayaran, simpan grup dengan minimal 100 baris, lalu pilih kolom dan urutkan. Menaruh `COUNT(*) >= 100` di `WHERE` adalah error, karena saat itu belum ada grup.

## Beberapa hitungan sekaligus: FILTER

Untuk menghitung beberapa hal dalam satu kali jalan, tambahkan `FILTER (WHERE ...)` ke sebuah agregat. Lebih rapi daripada `CASE` di dalam `SUM`, dan dibaca seperti pertanyaannya:

~~~sql run
SELECT payment,
       COUNT(*)                                  AS all_orders,
       COUNT(*) FILTER (WHERE status = 'completed') AS completed,
       ROUND(100.0 * COUNT(*) FILTER (WHERE status <> 'completed') / COUNT(*), 1) AS problem_pct
FROM orders
GROUP BY payment
ORDER BY all_orders DESC;
~~~

Perhatikan `100.0`: di banyak database, membagi dua bilangan bulat menghasilkan bilangan bulat, jadi `3 / 40` menjadi `0`. Mengalikan dengan desimal lebih dulu menjaga pecahannya. `ROUND(x, 1)` menyimpan satu angka di belakang koma.

<!-- exercise: orders-per-payment | Pesanan selesai per metode pembayaran -->
Hitung pesanan yang **selesai** per metode pembayaran. Kembalikan `payment` dan `orders`, dengan metode yang paling sering dipakai lebih dulu.

<!-- hint: Starter gagal karena `payment` tidak dikelompokkan dan tidak diagregatkan. Tambahkan `GROUP BY payment`. -->
<!-- hint: Hanya pesanan selesai: itu syarat `WHERE`, sebelum `GROUP BY`. -->
<!-- /exercise -->

<!-- exercise: category-prices | Harga per kategori -->
Untuk setiap `category` produk, kembalikan jumlah produk sebagai `products` dan harga rata-rata yang dibulatkan ke bilangan bulat sebagai `avg_price`. Simpan hanya kategori dengan **minimal dua** produk, dan urutkan berdasarkan `avg_price` dari besar ke kecil.

<!-- hint: `ROUND(AVG(price))` membulatkan rata-rata ke bilangan bulat. -->
<!-- hint: "Minimal dua produk" adalah syarat untuk grup, jadi tempatnya di `HAVING`. -->
<!-- /exercise -->

<!-- quiz -->
1. `customers` punya 120 baris dan 9 di antaranya tanpa channel. Berapa `COUNT(channel)`?
   - [ ] 120
   - [x] 111
   - [ ] 9
   > COUNT sebuah kolom melewati NULL; COUNT(*) menghitung setiap baris.
2. Kenapa `SELECT status, payment, COUNT(*) FROM orders GROUP BY status` gagal?
   - [x] payment tidak dikelompokkan dan tidak diagregatkan, padahal satu grup status berisi banyak pembayaran berbeda
   - [ ] COUNT(*) tidak bisa dipakai bersama GROUP BY
   - [ ] status harus ditulis setelah payment
   > Setiap kolom yang dipilih harus ada di GROUP BY atau di dalam agregat.
3. Di mana tempat syarat tentang `SUM(quantity)`?
   - [ ] WHERE
   - [x] HAVING
   - [ ] ORDER BY
   > Agregat baru ada setelah pengelompokan, dan HAVING adalah penyaring yang berjalan saat itu.
4. Apa hasil `SELECT 3 / 40` di database yang melakukan pembagian bilangan bulat, dan bagaimana menghindarinya?
   - [x] 0; kalikan dengan 100.0 atau ubah ke desimal sebelum membagi
   - [ ] 0.075; tidak ada yang perlu dihindari
   - [ ] Error; pakai ROUND
   > Pembagian bilangan bulat membuang pecahannya. Jadikan salah satu sisi desimal lebih dulu.
5. Apa yang dihitung `COUNT(*) FILTER (WHERE status = 'completed')`?
   - [ ] Semua pesanan, lalu membuang yang selesai
   - [x] Hanya baris dalam grup yang statusnya completed
   - [ ] Jumlah status yang berbeda
   > FILTER membatasi baris yang dilihat satu agregat, tanpa memengaruhi kolom lain.
<!-- /quiz -->
