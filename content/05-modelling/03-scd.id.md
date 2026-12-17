---
title: Slowly changing dimension
summary: Apa yang dilakukan ketika atribut sebuah dimensi berubah dari waktu ke waktu, type 1 (menimpa) dan type 2 (menambah baris dengan tanggal berlaku), cara menerapkan perubahan type 2 dengan SQL, dan men-join fakta ke versi yang benar pada saat itu.
---

## Dimensi berubah

Seorang pelanggan pindah dari Bandung ke Jakarta. Sebuah produk mendapat harga baru. Sebuah toko mengubah jam bukanya. Baris dimensi menggambarkan sesuatu, dan sesuatu itu berubah, pelan-pelan dan tidak teratur. Pertanyaannya adalah apa yang harus diingat warehouse:

- Jika seorang pelanggan pindah, apakah penjualan tahun lalu dihitung untuk Bandung (tempat tinggalnya saat itu) atau Jakarta (tempat tinggalnya sekarang)?
- Jika harga menu berubah, apakah laporan penjualan lama harus menampilkan harga lama?

Inilah **slowly changing dimension** (SCD), dan jawaban klasiknya diberi nomor.

<!-- viz: scd -->

## Type 1: menimpa

Ganti nilai lama. Sederhana, tanpa sejarah: setiap laporan, termasuk yang lama, sekarang menampilkan nilai baru. Tepat untuk koreksi (nama yang salah eja) dan untuk atribut yang tidak dianalisis dari waktu ke waktu.

## Type 2: menambah baris baru

Simpan baris lama tetapi tandai sudah berakhir, lalu tambahkan baris baru dengan nilai baru. Setiap baris membawa:

- `valid_from` dan `valid_to`: periode ketika baris itu benar (`valid_to` NULL untuk baris saat ini),
- `is_current`: penanda "versi terbaru", yang diinginkan kebanyakan query,
- **surrogate key** sendiri, karena satu produk sekarang punya beberapa baris.

Type 2 menyimpan sejarah dengan tepat, dengan harga baris lebih banyak dan join yang lebih hati-hati. Ini pilihan yang biasa untuk atribut yang dianalisis dari waktu ke waktu: kota atau segmen pelanggan, manajer toko, kategori atau harga daftar produk.

(Ada tipe lain, seperti type 3, yang menyimpan nilai sebelumnya di kolom tambahan, tetapi type 1 dan 2 mencakup kebanyakan kasus nyata.)

## Menerapkan perubahan type 2

Sebuah perubahan terdiri dari dua pernyataan, dan keduanya tempatnya dalam satu transaksi supaya dimensinya tidak pernah terlihat setengah berubah:

~~~sql run
CREATE TABLE dim_product AS
SELECT product_id, name, category, price,
       DATE '2025-01-01' AS valid_from,
       CAST(NULL AS DATE) AS valid_to,
       TRUE AS is_current
FROM products;

BEGIN;
UPDATE dim_product
SET valid_to = DATE '2025-10-01', is_current = FALSE
WHERE product_id = 6 AND is_current;

INSERT INTO dim_product
SELECT product_id, name, category, 38000, DATE '2025-10-01', NULL, TRUE
FROM products
WHERE product_id = 6;
COMMIT;

SELECT *
FROM dim_product
WHERE product_id = 6
ORDER BY valid_from;
~~~

## Join ke versi yang benar saat itu

Dengan type 2, sebuah fakta harus di-join ke baris yang berlaku **pada tanggal fakta itu**, bukan hanya pada id produk, kalau tidak setiap penjualan akan cocok dengan kedua versi:

```sql
JOIN dim_product AS p
  ON p.product_id = f.product_id
 AND f.sale_date >= p.valid_from
 AND (p.valid_to IS NULL OR f.sale_date < p.valid_to)
```

`valid_to` bersifat eksklusif: baris yang berlaku dari 1 Januari sampai 1 Oktober mencakup sampai saat terakhir 30 September. Memakai konvensi yang sama di mana-mana, awal termasuk dan akhir tidak termasuk, membuat versi berurutan tidak pernah tumpang tindih dan tidak pernah meninggalkan celah.

Warehouse sering membangun dimensi type 2 secara otomatis dari **snapshot**: fitur snapshot di dbt, misalnya, membandingkan baris sumber hari ini dengan kemarin lalu menuliskan kolom masa berlakunya untukmu.

<!-- exercise: scd2-change | Catat kepindahan seorang pelanggan -->
Bangun `dim_customer` dari `customers` dengan kolom `customer_id`, `name`, `city`, `valid_from` (`signup_date` setiap pelanggan), `valid_to` (NULL), dan `is_current` (TRUE). Pelanggan 2 pindah ke `'Bandung'` pada `2025-09-01`: catat sebagai perubahan type 2. Lalu kembalikan semua baris pelanggan 2 dengan `customer_id`, `city`, `valid_from`, `valid_to`, dan `is_current`, yang paling lama lebih dulu.

<!-- hint: Starter-nya type 1: menimpa. Tutup baris saat ini sebagai gantinya (`valid_to`, `is_current = FALSE`). -->
<!-- hint: Lalu masukkan baris baru untuk pelanggan 2 dengan kota baru, `valid_from` 2025-09-01, dan `is_current` TRUE. -->
<!-- /exercise -->

<!-- quiz -->
1. Nama sebuah produk salah ketik, sekarang sudah diperbaiki. Type SCD mana yang cocok?
   - [x] Type 1: menimpa, karena nilai lamanya tidak pernah benar
   - [ ] Type 2: menambah baris
   - [ ] Hapus produknya
   > Koreksi bukan sejarah; menimpa adalah tindakan yang benar.
2. Seorang pelanggan pindah kota, dan bisnis ingin penjualan dilaporkan menurut tempat tinggal pelanggan saat itu. Type mana?
   - [ ] Type 1
   - [x] Type 2
   - [ ] Tidak keduanya, kota tidak pernah berubah
   > Type 2 menyimpan setiap versi bersama periode berlakunya.
3. Kenapa dimensi type 2 butuh surrogate key?
   - [ ] Untuk menghemat ruang
   - [x] Satu business key (produk 6) sekarang punya beberapa baris, jadi tidak lagi menunjuk satu baris
   - [ ] Surrogate key diurutkan lebih cepat
   > Setiap versi butuh identitasnya sendiri.
4. Sebuah fakta di-join ke dimensi type 2 hanya berdasarkan id produk. Apa yang terjadi?
   - [ ] Tidak ada, join-nya benar
   - [x] Setiap fakta cocok dengan setiap versi produk, jadi totalnya terhitung beberapa kali
   - [ ] Hanya baris saat ini yang cocok
   > Join berdasarkan id dan tanggal yang berada di dalam periode berlaku baris itu.
<!-- /quiz -->
