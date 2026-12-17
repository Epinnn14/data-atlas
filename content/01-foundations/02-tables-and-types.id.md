---
title: Tabel, tipe data, dan data tidy
summary: Baris, kolom, dan grain sebuah tabel, tipe data dan kenapa itu penting, key yang mengenali baris, serta bentuk tidy yang membuat data mudah dianalisis.
---

## Baris, kolom, dan grain

Hampir semua data bisnis tinggal di **tabel**: baris dan kolom, seperti spreadsheet dengan aturan yang lebih ketat. Setiap kolom punya satu nama dan satu tipe, dan setiap baris menggambarkan satu hal.

Apa "satu hal" itu disebut **grain** tabel, dan itulah pertanyaan pertama untuk setiap tabel yang kamu temui:

- `orders`: satu baris per pesanan.
- `order_items`: satu baris per produk **di dalam** pesanan. Pesanan berisi latte dan croissant punya dua baris di sini.
- `events`: satu baris per ketukan di aplikasi.

Salah memahami grain adalah penyebab paling umum angka yang salah. Jika kamu menghitung baris `order_items` dengan anggapan sedang menghitung pesanan, pagi yang ramai terlihat lebih besar dari kenyataannya.

`COUNT(*)` menghitung baris dan `COUNT(DISTINCT kolom)` menghitung nilai yang berbeda. Bersama-sama keduanya memeriksa grain:

~~~sql run
SELECT COUNT(*)                 AS item_rows,
       COUNT(DISTINCT order_id) AS different_orders
FROM order_items;
~~~

Baris item lebih banyak daripada pesanan, jadi `order_items` lebih halus daripada `orders`: sebagian pesanan berisi beberapa produk.

## Tipe data

Setiap kolom punya **tipe**, yang menentukan nilai apa yang boleh dan apa yang bisa kamu lakukan dengannya:

| Tipe | Berisi | Contoh | Kamu bisa |
| --- | --- | --- | --- |
| `INTEGER`, `BIGINT` | bilangan bulat | `3`, `35000` | menjumlah, merata-rata, membandingkan |
| `DECIMAL(p, s)`, `DOUBLE` | bilangan dengan pecahan | `4.5`, `0.15` | sama; `DECIMAL` eksak, untuk uang |
| `VARCHAR` | teks | `'Bandung'` | membandingkan, mencari, memotong |
| `DATE` | satu hari kalender | `2025-03-14` | menambah hari, mengambil bulan atau hari |
| `TIMESTAMP` | hari dan jam | `2025-03-14 08:15:00` | sama, ditambah jam dan menit |
| `BOOLEAN` | benar atau salah | `true` | menyaring |

Tipe bukan hal kecil. Tanggal yang disimpan sebagai teks seperti `'14/03/2025'` diurutkan sebagai teks, sehingga `'02/04/2025'` muncul sebelum `'14/03/2025'` walaupun April lebih lambat. Angka yang disimpan sebagai teks tidak bisa dijumlahkan. Sebagian besar pembersihan data adalah memastikan setiap kolom bertipe benar.

`DESCRIBE` menampilkan kolom-kolom sebuah tabel beserta tipenya:

~~~sql run
DESCRIBE orders;
~~~

Nilai rupiah di Kopi Kita adalah bilangan bulat, jadi bertipe `INTEGER`. Mata uang dengan sen memakai `DECIMAL(12, 2)`, jangan tipe floating point: `0.1 + 0.2` tidak persis `0.3` dalam floating point, dan uang harus pas.

## Key

**Primary key** adalah kolom (atau gabungan kolom) yang nilainya berbeda di setiap baris, sehingga menunjuk tepat satu baris: `customer_id` di `customers`, `order_id` di `orders`. Untuk `order_items` key-nya adalah pasangan `(order_id, product_id)`.

**Foreign key** adalah kolom yang berisi primary key tabel lain, untuk menyatakan "baris ini milik baris itu": `orders.customer_id` menunjuk ke satu baris di `customers`. Key adalah cara tabel di-join, yang menjadi satu pelajaran tersendiri nanti.

Database menjaga keduanya: ia menolak pesanan kedua dengan `order_id` yang sama, dan pesanan untuk pelanggan yang tidak ada.

## Data tidy

Angka yang sama bisa disusun dalam banyak bentuk. Untuk analisis, satu bentuk paling cocok, dan bentuk itu punya nama: **data tidy**.

1. Setiap **variabel** adalah kolom.
2. Setiap **observasi** adalah baris.
3. Setiap jenis observasi adalah satu tabel.

<!-- viz: tidy-data -->

Spreadsheet yang dibuat untuk manusia sering kali lebar: satu kolom per bulan, total di baris terakhir, judul yang digabung. Enak dibaca, sulit dihitung. Sebelum menganalisis sheet seperti itu, kamu mengubahnya ke bentuk tidy; SQL dan pandas sama-sama mengharapkan bentuk itu.

## File pembawa tabel

Tabel berpindah antar sistem dalam bentuk file. Yang paling sering kamu temui:

- **CSV**: teks biasa, satu baris per baris data, nilai dipisah koma. Semua alat bisa membacanya, tetapi tidak punya tipe, jadi tanggal dan angka harus ditebak saat dibaca. Data Kopi Kita masuk ke DuckDB sebagai file CSV.
- **JSON**: teks dengan objek dan list bersarang, umum untuk data dari API web dan aplikasi. Fleksibel, tetapi perlu diratakan menjadi baris dan kolom.
- **Parquet**: format biner per kolom dengan tipe dan kompresi. Jauh lebih kecil dan cepat untuk analisis; format yang umum di data lake.
- **Excel**: yang dikirim pengguna bisnis. Berguna, tetapi waspadai sel gabungan, baris total, dan tanggal yang sebenarnya teks.

<!-- exercise: grain | Periksa grain order_items -->
Tulis satu query pada `order_items` yang mengembalikan dua kolom:

- `item_rows`: jumlah baris tabel,
- `orders`: jumlah nilai `order_id` yang **berbeda**.

<!-- hint: Tambahkan kolom kedua setelah koma: `COUNT(DISTINCT order_id) AS orders`. -->
<!-- /exercise -->

<!-- quiz -->
1. Sebuah tabel punya satu baris untuk setiap produk di setiap pesanan. Apa grain-nya?
   - [ ] Satu baris per pesanan
   - [x] Satu baris per produk di dalam pesanan
   - [ ] Satu baris per produk
   > Pesanan berisi tiga produk punya tiga baris, jadi grain-nya pesanan dan produk bersama-sama.
2. Tanggal daftar disimpan sebagai teks seperti `'14/03/2025'`. Apa yang salah saat diurutkan?
   - [x] Teks diurutkan per karakter, jadi hari muncul lebih dulu dan urutannya bukan urutan kalender
   - [ ] Tidak ada, teks diurutkan seperti tanggal
   - [ ] Database menolak mengurutkan teks
   > Teks diurutkan karakter demi karakter. Simpan tanggal sebagai DATE, atau sebagai teks ISO (2025-03-14) yang kebetulan urut dengan benar.
3. Kolom mana yang bisa menjadi primary key `customers`?
   - [x] `customer_id`
   - [ ] `city`
   - [ ] `signup_date`
   > Primary key harus berbeda di setiap baris; banyak pelanggan tinggal di kota yang sama atau mendaftar di hari yang sama.
4. Susunan mana yang tidy?
   - [ ] Satu baris per toko dengan satu kolom penjualan untuk setiap bulan
   - [x] Satu baris per toko dan bulan, dengan kolom toko, bulan, dan penjualan
   - [ ] Satu baris per bulan dengan satu kolom per toko
   > Di data tidy setiap variabel (toko, bulan, penjualan) adalah kolom dan setiap observasi adalah baris.
5. Kenapa uang sebaiknya disimpan sebagai `DECIMAL` atau bilangan bulat, bukan `DOUBLE`?
   - [ ] DOUBLE tidak bisa menyimpan jumlah besar
   - [x] Floating point tidak bisa menyimpan kebanyakan pecahan desimal dengan tepat, jadi jumlahnya bergeser
   - [ ] DECIMAL memakai ruang lebih kecil
   > 0.1 + 0.2 adalah 0.30000000000000004 dalam floating point. Uang harus pas.
<!-- /quiz -->
