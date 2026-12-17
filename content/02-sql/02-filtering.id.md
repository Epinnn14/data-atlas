---
title: Menyaring baris dengan WHERE
summary: Syarat dengan perbandingan, AND, OR, dan NOT, jalan pintas IN, BETWEEN, dan LIKE, kenapa NULL butuh IS NULL, serta CASE untuk memasukkan nilai ke kategori.
---

## WHERE menyimpan baris yang lolos

`WHERE` menerima sebuah syarat dan hanya menyimpan baris yang membuat syarat itu benar. Ia berjalan tepat setelah `FROM`, sebelum apa pun dihitung.

~~~sql run
SELECT order_id, ordered_at, status, payment
FROM orders
WHERE status = 'cancelled'
ORDER BY ordered_at
LIMIT 10;
~~~

Nilai teks ditulis dengan tanda kutip **tunggal**: `'cancelled'`. Tanda kutip ganda berarti nama kolom di SQL, jadi `"cancelled"` akan mencari sebuah kolom. Perbandingan teks itu persis: `'Cancelled'` dengan C besar tidak cocok dengan apa pun di sini.

Operator perbandingannya adalah `=`, `<>` (tidak sama; `!=` juga bisa), `<`, `<=`, `>`, dan `>=`. Semuanya bekerja untuk angka, teks (urutan abjad), dan tanggal:

~~~sql run
SELECT order_id, ordered_at
FROM orders
WHERE ordered_at >= '2025-12-24'
ORDER BY ordered_at;
~~~

## AND, OR, NOT

Gabungkan syarat dengan `AND` (keduanya harus benar), `OR` (minimal satu), dan `NOT`. `AND` mengikat lebih kuat daripada `OR`, persis seperti `×` sebelum `+`, jadi mencampurnya tanpa kurung adalah bug klasik:

~~~sql run
-- Maksudnya: pesanan selesai yang dibayar dengan kartu atau tunai
SELECT COUNT(*) AS wrong
FROM orders
WHERE status = 'completed' AND payment = 'card' OR payment = 'cash';

SELECT COUNT(*) AS right
FROM orders
WHERE status = 'completed' AND (payment = 'card' OR payment = 'cash');
~~~

Query pertama dibaca sebagai `(completed AND card) OR cash`, jadi pesanan tunai yang dibatalkan ikut terhitung. Saat syarat mencampur `AND` dan `OR`, selalu tulis kurungnya.

## Jalan pintas: IN, BETWEEN, LIKE

- `x IN ('a', 'b', 'c')` adalah cara singkat menulis `x = 'a' OR x = 'b' OR x = 'c'`.
- `x BETWEEN a AND b` berarti `x >= a AND x <= b`, kedua ujung ikut.
- `x LIKE 'pola'` mencocokkan teks, dengan `%` mewakili rangkaian karakter apa pun dan `_` tepat satu karakter. `ILIKE` sama, tetapi mengabaikan huruf besar kecil.

~~~sql run
SELECT name, category, price
FROM products
WHERE category IN ('coffee', 'non-coffee')
  AND price BETWEEN 25000 AND 32000
  AND name ILIKE '%latte%';
~~~

Hati-hati dengan `BETWEEN` dan timestamp. `ordered_at BETWEEN '2025-03-01' AND '2025-03-31'` berhenti di tengah malam pada **awal** 31 Maret dan melewatkan seluruh hari itu. Untuk rentang waktu, pakai interval setengah terbuka: `>=` saat pertama, `<` saat pertama setelahnya.

~~~sql run
SELECT COUNT(*) AS march_orders
FROM orders
WHERE ordered_at >= '2025-03-01'
  AND ordered_at <  '2025-04-01';
~~~

## NULL: tidak diketahui, bukan kosong

`NULL` menandai nilai yang hilang atau tidak diketahui. Ia bukan nol dan bukan teks kosong: ia berarti "kita tidak tahu". Perbandingan apa pun dengan nilai yang tidak diketahui memberi hasil yang tidak diketahui, jadi `channel = NULL` tidak pernah benar, begitu pula `channel <> 'instagram'` untuk pelanggan yang channel-nya NULL.

<!-- viz: null-logic -->

Periksa nilai yang hilang dengan `IS NULL` dan `IS NOT NULL`:

~~~sql run
SELECT name, city, channel
FROM customers
WHERE channel IS NULL;
~~~

Ini penting setiap kali kamu menyaring. "Pelanggan yang tidak datang dari Instagram" yang ditulis `channel <> 'instagram'` diam-diam membuang sembilan pelanggan yang channel-nya tidak diketahui. Putuskan apakah mereka termasuk jawaban, dan tulis `channel <> 'instagram' OR channel IS NULL` jika ya.

## CASE: memasukkan nilai ke kategori

`CASE` adalah if-then-else di SQL. Ia memeriksa setiap `WHEN` berurutan dan mengembalikan yang pertama cocok; `ELSE` mencakup sisanya (tanpa itu, hasilnya NULL):

~~~sql run
SELECT name,
       price,
       CASE
         WHEN price < 25000 THEN 'budget'
         WHEN price < 35000 THEN 'regular'
         ELSE 'premium'
       END AS price_band
FROM products
ORDER BY price, name;
~~~

Karena syarat diperiksa berurutan, yang kedua tidak perlu `price >= 25000`: setiap baris yang sampai di sana sudah gagal di syarat pertama.

<!-- exercise: december-problems | Pesanan bermasalah di bulan Desember -->
Daftarkan pesanan dari **Desember 2025** yang **dibatalkan atau di-refund**. Kembalikan `order_id`, `ordered_at`, dan `status`, yang paling lama lebih dulu.

<!-- hint: `status IN ('cancelled', 'refunded')` mencakup kedua status. -->
<!-- hint: Untuk bulannya, pakai `ordered_at >= '2025-12-01' AND ordered_at < '2026-01-01'`, lalu akhiri dengan `ORDER BY ordered_at`. -->
<!-- /exercise -->

<!-- exercise: unknown-channel | Pelanggan tanpa channel -->
Kopi Kita tidak tahu bagaimana sebagian pelanggan menemukannya. Kembalikan `name` dan `city` pelanggan-pelanggan itu, diurutkan berdasarkan `name`.

<!-- hint: `= NULL` tidak pernah benar. Nilai yang hilang dicari dengan `IS NULL`. -->
<!-- /exercise -->

<!-- exercise: price-bands | Kelompok harga -->
Kembalikan `name`, `price`, dan kolom `band` untuk setiap produk, yang bernilai `'under 25k'` jika harganya di bawah 25 000, `'25k to 35k'` jika di bawah 35 000, dan `'35k and up'` selain itu. Urutkan berdasarkan `price` lalu `name`.

<!-- hint: Ikuti contoh CASE di atas dan ganti labelnya. Akhiri dengan `END AS band`. -->
<!-- /exercise -->

<!-- quiz -->
1. Apa yang disimpan `WHERE status = 'completed' AND payment = 'card' OR payment = 'cash'`?
   - [ ] Pesanan selesai yang dibayar kartu atau tunai
   - [x] Pesanan kartu yang selesai, ditambah setiap pesanan tunai apa pun statusnya
   - [ ] Tidak ada, syaratnya tidak sah
   > AND mengikat lebih kuat daripada OR. Kurung di sekitar bagian OR memberi arti yang dimaksud.
2. Syarat mana yang menemukan pelanggan yang channel-nya kosong?
   - [ ] `channel = NULL`
   - [ ] `channel = ''`
   - [x] `channel IS NULL`
   > Membandingkan dengan NULL menghasilkan NULL, yang dianggap tidak benar oleh WHERE. IS NULL adalah pemeriksaan untuk nilai yang hilang.
3. Kenapa `ordered_at BETWEEN '2025-03-01' AND '2025-03-31'` adalah bug untuk kolom timestamp?
   - [x] Ia berakhir di saat pertama 31 Maret, jadi pesanan di hari itu terlewat
   - [ ] BETWEEN tidak bisa dipakai untuk timestamp
   - [ ] Ia ikut mencakup April
   > '2025-03-31' menjadi tengah malam. Pakai >= awal dan < awal bulan berikutnya.
4. `channel <> 'instagram'` dipakai untuk mencari pelanggan yang tidak datang dari Instagram. Pelanggan mana yang hilang dari hasil?
   - [ ] Yang dari Instagram
   - [x] Yang channel-nya NULL
   - [ ] Tidak ada
   > NULL <> 'instagram' bernilai NULL, bukan TRUE, jadi baris itu dibuang.
5. Sebuah `CASE` tidak punya `ELSE`, dan sebuah baris tidak cocok dengan `WHEN` mana pun. Apa hasilnya?
   - [ ] Error
   - [ ] Teks kosong
   - [x] NULL
   > Tanpa ELSE, CASE kembali ke NULL.
<!-- /quiz -->
