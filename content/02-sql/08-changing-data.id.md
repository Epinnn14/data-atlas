---
title: Membuat tabel dan mengubah data
summary: CREATE TABLE dengan tipe dan constraint, INSERT, UPDATE, dan DELETE, bagaimana foreign key melindungi baris terkait, transaksi yang membuat beberapa perubahan terjadi semua atau tidak sama sekali, serta view dan CREATE TABLE AS untuk menyimpan query.
---

## Membaca adalah sebagian besar pekerjaan, tetapi bukan semuanya

Analis kebanyakan membaca data. Tetap saja, setiap pekerjaan data kadang membuat tabel: daftar promosi untuk di-join, salinan bersih sebuah ekspor, ringkasan yang dibaca dashboard. Engineer membuat dan mengubah tabel sepanjang hari. Pelajaran ini membahas pernyataan untuk itu, yang disebut **DDL** (definisi data: `CREATE`, `ALTER`, `DROP`) dan **DML** (manipulasi data: `INSERT`, `UPDATE`, `DELETE`).

Setiap run di kursus ini mulai dari salinan data yang baru, jadi bereksperimenlah dengan bebas: tidak ada perubahan yang terbawa ke run berikutnya.

## CREATE TABLE dan constraint

Sebuah tabel didefinisikan oleh kolom-kolomnya, tipe-tipenya, dan aturan yang harus dipatuhi datanya, yang disebut **constraint**:

~~~sql run
CREATE TABLE promos (
  code         VARCHAR PRIMARY KEY,
  discount_pct INTEGER NOT NULL CHECK (discount_pct BETWEEN 1 AND 50),
  ends_on      DATE
);

INSERT INTO promos (code, discount_pct, ends_on)
VALUES ('PAGI10', 10, '2025-12-31'),
       ('NEWAPP', 20, NULL);

SELECT * FROM promos;
~~~

| Constraint | Menjamin |
| --- | --- |
| `PRIMARY KEY` | setiap nilai berbeda dan tidak NULL |
| `NOT NULL` | kolomnya selalu punya nilai |
| `UNIQUE` | tidak ada dua baris dengan nilai yang sama |
| `CHECK (...)` | syaratnya berlaku untuk setiap baris |
| `REFERENCES t (kol)` | nilainya ada di tabel lain (foreign key) |

Constraint adalah kualitas data yang paling murah: baris yang buruk ditolak saat datang, bukan ditemukan berbulan-bulan kemudian di sebuah laporan. Coba masukkan `('PAGI10', 5, NULL)` sekali lagi, atau diskon 80, lalu baca error-nya.

## INSERT, UPDATE, DELETE

`INSERT` menambah baris, baik dari `VALUES` maupun dari sebuah query (`INSERT INTO t SELECT ...`). `UPDATE` mengubah kolom pada baris yang cocok dengan `WHERE`-nya; `DELETE` menghapusnya:

~~~sql run
UPDATE products
SET price = price + 2000
WHERE category = 'food';

SELECT name, price
FROM products
WHERE category = 'food'
ORDER BY name;
~~~

`WHERE` adalah segalanya di sini. `UPDATE products SET price = 0` tanpa `WHERE` mengubah setiap produk. Kebiasaan yang baik: tulis `WHERE`-nya sebagai `SELECT` dulu, pastikan hasilnya tepat baris yang kamu maksud, lalu ubah menjadi `UPDATE` atau `DELETE`.

## Foreign key melindungi baris terkait

`order_items.order_id` merujuk ke `orders`. Menghapus pesanan yang masih punya item akan meninggalkan item yang menunjuk ke kekosongan, jadi database menolaknya:

~~~sql run fails
DELETE FROM orders
WHERE status = 'cancelled';
~~~

Solusinya hapus anaknya dulu, baru induknya. Di sistem sungguhan pesanan yang dibatalkan jarang dihapus sama sekali: statusnya adalah catatan tentang apa yang terjadi.

## Transaksi: semua atau tidak sama sekali

**Transaksi** mengelompokkan pernyataan sehingga semuanya berhasil atau gagal bersama. Di antara `BEGIN` dan `COMMIT`, perubahannya masih sementara; `ROLLBACK` membatalkan semuanya:

~~~sql run
BEGIN;
DELETE FROM order_items;
ROLLBACK;

SELECT COUNT(*) AS items_still_there
FROM order_items;
~~~

Transaksi yang membuat transfer bank aman: uangnya keluar dari satu rekening dan masuk ke rekening lain, atau tidak keduanya. Di pipeline data, transaksi membuat sebuah pemuatan lengkap atau tidak terlihat sama sekali, tidak pernah setengah jadi.

## Menyimpan query: view dan CREATE TABLE AS

**View** adalah query yang disimpan dengan nama. Ia tidak menyimpan data; setiap kali kamu memilih darinya, query-nya berjalan:

~~~sql run
CREATE VIEW completed_orders AS
SELECT *
FROM orders
WHERE status = 'completed';

SELECT payment, COUNT(*) AS orders
FROM completed_orders
GROUP BY payment
ORDER BY orders DESC;
~~~

`CREATE TABLE nama AS SELECT ...` justru menyimpan hasilnya sebagai tabel sungguhan: lebih cepat dibaca, tetapi tidak berubah ketika data sumbernya berubah sampai kamu membangunnya lagi. View untuk definisi yang harus dipakai bersama ("pesanan selesai adalah..."), tabel untuk hasil yang mahal dihitung. Memilih di antara keduanya, dan membangun ulang tabel sesuai jadwal, adalah pekerjaan sehari-hari analytics engineering.

<!-- viz: kopi-erd -->

<!-- exercise: create-promos | Tabel promosi -->
Buat tabel `promos` dengan tiga kolom: `code` (teks, primary key), `discount_pct` (bilangan bulat yang tidak boleh NULL), dan `ends_on` (tanggal). Masukkan baris-baris ini, lalu kembalikan semuanya diurutkan berdasarkan `code`:

| code | discount_pct | ends_on |
| --- | --- | --- |
| `PAGI10` | 10 | 2025-12-31 |
| `NEWAPP` | 20 | (tidak ada) |
| `KOPI5` | 5 | 2025-08-17 |

<!-- hint: Tambahkan dua kolom dengan tipenya: `discount_pct INTEGER NOT NULL` dan `ends_on DATE`. -->
<!-- hint: Tanggal yang tidak ada ditulis `NULL`, tanpa tanda kutip. -->
<!-- /exercise -->

<!-- exercise: remove-cancelled | Hapus pesanan yang dibatalkan -->
Hapus setiap pesanan yang **dibatalkan** beserta item-itemnya, dengan urutan yang diizinkan foreign key. Lalu kembalikan setiap `status` yang tersisa dengan jumlah pesanannya sebagai `orders`, diurutkan berdasarkan `status`.

<!-- hint: Item menunjuk ke pesanan, jadi item harus dihapus lebih dulu. -->
<!-- hint: `DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE status = 'cancelled')`. -->
<!-- /exercise -->

<!-- quiz -->
1. Constraint mana yang membuat database menolak diskon 80% ketika aturannya "1 sampai 50"?
   - [ ] NOT NULL
   - [ ] PRIMARY KEY
   - [x] CHECK (discount_pct BETWEEN 1 AND 50)
   > CHECK menegakkan syarat apa pun pada nilai sebuah baris.
2. Apa akibat `UPDATE products SET price = price + 2000` tanpa WHERE?
   - [ ] Tidak ada, WHERE wajib
   - [x] Menaikkan harga setiap produk
   - [ ] Menaikkan harga produk pertama
   > UPDATE dan DELETE berlaku untuk setiap baris kecuali WHERE membatasinya.
3. Kenapa `DELETE FROM orders WHERE status = 'cancelled'` gagal pada data ini?
   - [x] Pesanan-pesanan itu masih punya baris di order_items yang merujuk ke sana
   - [ ] Pesanan tidak pernah bisa dihapus
   - [ ] status bukan sebuah kolom
   > Foreign key mencegah anak menunjuk ke induk yang tidak ada; hapus anaknya dulu.
4. Apa yang dilakukan ROLLBACK?
   - [ ] Mengulang pernyataan terakhir
   - [x] Membatalkan setiap perubahan sejak BEGIN
   - [ ] Menghapus tabelnya
   > Transaksi itu semua atau tidak sama sekali: COMMIT menyimpan perubahan, ROLLBACK membuangnya.
5. Apa beda view dan tabel yang dibuat dengan CREATE TABLE AS?
   - [x] View menyimpan query dan menjalankannya setiap kali; tabel menyimpan hasilnya sekali
   - [ ] View lebih cepat dibaca
   - [ ] Tidak ada bedanya
   > View selalu terbaru tetapi menghitung setiap kali; tabel cepat tetapi harus dibangun ulang saat sumbernya berubah.
<!-- /quiz -->
