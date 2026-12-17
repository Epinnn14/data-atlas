---
title: Kenalan dengan Kopi Kita, data contoh
summary: Tur tujuh tabel yang dipakai setiap pelajaran, bagaimana tabel-tabel itu terhubung lewat key, dan cara cepat mengenal tabel yang belum dikenal dengan DESCRIBE, SUMMARIZE, dan melihat beberapa barisnya.
---

## Bisnisnya

Kopi Kita menjual kopi, teh, makanan, dan biji kopi kemasan di enam toko: dua di Jakarta, dan masing-masing satu di Bandung, Surabaya, Yogyakarta, dan Medan. Pelanggan memesan di kasir atau di aplikasi, dan membayar dengan QRIS, e-wallet, kartu, atau tunai. Datanya mencakup tahun 2025.

Sepanjang kursus kamu akan menjawab pertanyaan pemiliknya: toko dan produk mana yang paling menghasilkan, siapa yang kembali, di mana funnel aplikasi bocor, dan apakah datanya bisa dipercaya.

## Tabel-tabelnya

<!-- viz: kopi-erd -->

| Tabel | Grain | Baris |
| --- | --- | --- |
| `stores` | satu kedai kopi | 6 |
| `customers` | satu pelanggan terdaftar | 120 |
| `products` | satu item di menu | 14 |
| `orders` | satu pesanan | 600 |
| `order_items` | satu produk di dalam pesanan | sekitar 1 000 |
| `events` | satu aksi di aplikasi | sekitar 2 000 |
| `raw_customers` | satu baris ekspor yang berantakan, sebelum dibersihkan | 42 |

Panah di diagram adalah foreign key. Untuk tahu di kota mana sebuah pesanan dibuat, kamu mengikuti `orders.store_id` ke `stores`; untuk tahu isinya, kamu mengikuti `order_id` ke `order_items` lalu dari sana `product_id` ke `products`.

Dua detail yang perlu diketahui sekarang:

- `products.price` adalah harga hari ini. Harga yang benar-benar dibayar ada di `order_items.unit_price`. Ketika harga berubah, hanya yang kedua yang jujur tentang penjualan masa lalu.
- `orders.status` bernilai `completed`, `cancelled`, atau `refunded`. Pendapatan hanya menghitung pesanan yang selesai (completed).

## Mengenal sebuah tabel

Ketika bertemu tabel baru, tiga cara cepat ini memberi tahu sebagian besar yang kamu perlukan.

**Kolom dan tipenya**, dengan `DESCRIBE`:

~~~sql run
DESCRIBE customers;
~~~

**Beberapa baris**, untuk melihat seperti apa nilainya:

~~~sql run
SELECT *
FROM customers
LIMIT 8;
~~~

**Profil setiap kolom**, dengan `SUMMARIZE` milik DuckDB: nilai terkecil dan terbesar, kira-kira berapa nilai yang berbeda, rata-rata untuk angka, dan persentase nilai yang kosong (`null_percentage`).

~~~sql run
SUMMARIZE customers;
~~~

Profilnya sudah memunculkan pertanyaan: `channel` punya nilai kosong. Data yang hilang itu normal; yang penting adalah tahu di mana letaknya sebelum melaporkan sebuah angka. Kamu akan berkenalan dengan `NULL`, istilah database untuk "tidak diketahui", di pelajaran SQL.

## Memilih kolom

`SELECT *` bagus untuk melihat-lihat. Untuk jawaban, sebutkan kolom yang kamu perlukan, dalam urutan yang kamu mau, dipisah koma:

~~~sql run
SELECT name, city, signup_date
FROM customers
LIMIT 5;
~~~

Menyebut kolom membuat hasil lebih mudah dibaca, tetap berjalan ketika seseorang menambah kolom ke tabel, dan pada tabel besar jauh lebih cepat, karena database berorientasi kolom seperti DuckDB hanya membaca kolom-kolom itu.

<!-- exercise: menu | Menunya -->
Tampilkan **nama, kategori, dan harga** setiap produk, dengan urutan kolom seperti itu.

<!-- hint: Ganti `*` dengan ketiga nama kolom, dipisah koma. -->
<!-- /exercise -->

<!-- quiz -->
1. Untuk tahu di kota mana sebuah pesanan dibuat, tabel mana yang kamu perlukan?
   - [ ] `orders` dan `customers`
   - [x] `orders` dan `stores`
   - [ ] `orders` dan `products`
   > Toko sebuah pesanan adalah `orders.store_id`, dan kotanya adalah kolom di `stores`. Kota pelanggan bisa berbeda dengan kota toko.
2. Kenapa pendapatan dihitung dari `order_items.unit_price` dan bukan `products.price`?
   - [x] `unit_price` adalah yang dibayar saat itu; `price` adalah harga hari ini dan mungkin sudah berubah
   - [ ] `products.price` berupa teks
   - [ ] Keduanya selalu sama, mana saja boleh
   > Sejarah harus memakai nilai yang dicatat saat kejadian.
3. Apa yang diberikan `SUMMARIZE customers` tetapi tidak oleh `DESCRIBE customers`?
   - [ ] Tipe kolom
   - [x] Statistik tentang nilainya, seperti minimum, maksimum, dan persentase nilai kosong
   - [ ] Primary key
   > DESCRIBE menunjukkan struktur; SUMMARIZE memprofilkan data di dalamnya.
4. Kenapa menyebut kolom alih-alih `SELECT *` di query yang sudah jadi?
   - [ ] `SELECT *` bukan SQL yang sah
   - [x] Hasilnya lebih jelas, tetap aman saat ada kolom baru, dan database membaca lebih sedikit data
   - [ ] Kolom yang disebut otomatis diurutkan
   > SELECT * cocok untuk menjelajah, tetapi jawaban harus menyatakan persis apa isinya.
<!-- /quiz -->
