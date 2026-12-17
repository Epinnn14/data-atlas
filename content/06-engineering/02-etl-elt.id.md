---
title: ETL, ELT, dan pemuatan yang aman dijalankan dua kali
summary: Extract, transform, dan load dalam urutan mana pun, lapisan staging, pemuatan penuh dan inkremental dengan watermark, serta pemuatan idempoten dengan upsert, supaya menjalankan ulang job yang gagal tidak pernah menggandakan atau menghilangkan data.
---

## Memindahkan data sesuai jadwal

Pipeline menyalin data dari tempat data dibuat ke tempat data dianalisis, berulang-ulang. Tiga langkah, dalam salah satu dari dua urutan:

- **ETL** (extract, transform, load): bersihkan dan bentuk ulang datanya di perjalanan, lalu muat hasilnya. Umum ketika penyimpanan masih mahal dan untuk data sensitif yang harus disaring sebelum mendarat.
- **ELT** (extract, load, transform): muat data mentah lebih dulu, lalu transformasikan di dalam warehouse dengan SQL. Pendekatan yang biasa sekarang: warehouse murah dan cepat, data mentah tetap tersimpan, dan transformasi bisa dijalankan ulang dan diubah nanti.

<!-- viz: data-lifecycle -->

## Lapisan

Warehouse ELT diatur dalam lapisan, masing-masing dibangun dari lapisan sebelumnya:

1. **Raw** (atau bronze, landing): persis yang dikirim sumber, tidak pernah diedit. Jika sebuah transformasi salah, kamu membangun ulang dari sini.
2. **Staging** (silver): satu model per tabel sumber, dengan tipe yang diperbaiki, kolom yang diganti nama, dan duplikat yang dibuang, seperti pelajaran pembersihan.
3. **Mart** (gold): star schema dan tabel ringkasan yang dibaca dashboard dan analis.

## Penuh atau inkremental

**Pemuatan penuh** menyalin seluruh sumber setiap kali. Sederhana dan selalu benar, tetapi lambat untuk tabel besar. **Pemuatan inkremental** hanya menyalin yang baru atau berubah sejak run terakhir. Ia butuh **watermark**: kolom yang menunjukkan apa yang baru (`updated_at`, id yang terus naik) dan nilai yang dicapai terakhir kali.

Pemuatan inkremental punya kasus-kasus pinggir. Baris bisa datang terlambat, dengan timestamp sebelum watermark. Baris bisa diubah setelah dimuat (pesanan yang di-refund seminggu kemudian). Pertahanan yang umum adalah memuat ulang jendela yang tumpang tindih dengan sebelumnya ("semuanya dari tiga hari terakhir") dan membuat pemuatannya aman untuk diulang.

## Pemuatan idempoten

Suatu hari pipeline akan gagal di tengah jalan, dan seseorang akan menjalankannya lagi. Sebuah pemuatan **idempoten** jika menjalankannya dua kali memberi hasil yang sama seperti sekali. `INSERT` biasa tidak: run kedua menggandakan setiap baris. Dua pola standarnya:

- **Upsert** (merge): masukkan baris baru, ganti baris yang key-nya sudah ada. DuckDB menulisnya `INSERT OR REPLACE INTO`; database lain punya `MERGE` atau `INSERT ... ON CONFLICT`.
- **Hapus lalu masukkan**: hapus irisan yang sedang dimuat (misalnya satu hari), lalu masukkan lagi, dalam satu transaksi.

~~~sql run
CREATE TABLE wh_orders (
  order_id INTEGER PRIMARY KEY, customer_id INTEGER, store_id INTEGER,
  ordered_at TIMESTAMP, status VARCHAR, payment VARCHAR
);
-- warehouse sudah dimuat sampai akhir November
INSERT INTO wh_orders SELECT * FROM orders WHERE ordered_at < '2025-12-01';

-- batch hari ini sengaja tumpang tindih beberapa hari dengan pemuatan terakhir
CREATE TABLE batch AS SELECT * FROM orders WHERE ordered_at >= '2025-11-25';

INSERT OR REPLACE INTO wh_orders SELECT * FROM batch;
INSERT OR REPLACE INTO wh_orders SELECT * FROM batch;   -- run ulang tidak mengubah apa pun

SELECT COUNT(*) AS orders, MAX(ordered_at) AS newest FROM wh_orders;
~~~

Enam ratus pesanan, sama dengan sumbernya, walaupun batch-nya tumpang tindih dan dimuat dua kali. Ganti `INSERT OR REPLACE` dengan `INSERT` biasa dan pemuatan pertama gagal karena primary key; tanpa primary key, tumpang tindihnya akan diam-diam terduplikasi. Key di warehouse yang membuat pemuatan ulang menjadi aman.

<!-- exercise: delete-insert | Pemuatan harian yang idempoten -->
Tabel warehouse `daily_sales` punya satu baris per toko dan hari. Tulis pemuatan untuk **2025-12-12** dengan pola hapus-lalu-masukkan, sehingga menjalankannya dua kali memberi tabel yang sama. Starter membangun tabel dengan hari-hari sebelumnya dan punya pemuatan yang tidak idempoten. Perbaiki pemuatannya, jalankan **dua kali**, lalu kembalikan `day`, `store_id`, dan `revenue` untuk `2025-12-12`, diurutkan berdasarkan `store_id`.

<!-- hint: Sebelum setiap insert, `DELETE FROM daily_sales WHERE day = DATE '2025-12-12'`. -->
<!-- hint: Bungkus delete dan insert dengan `BEGIN; ... COMMIT;` supaya tidak ada yang pernah melihat hari itu hilang. -->
<!-- /exercise -->

<!-- quiz -->
1. Apa perbedaan utama ETL dan ELT?
   - [x] ELT memuat data mentah lebih dulu lalu mentransformasikannya di dalam warehouse; ETL mentransformasikan sebelum memuat
   - [ ] ELT tidak mentransformasikan data
   - [ ] ETL hanya untuk streaming
   > Menyimpan data mentah di warehouse memungkinkan transformasi diperbaiki dan dijalankan ulang nanti.
2. Sebuah pemuatan memasukkan pesanan kemarin. Ia gagal di tengah jalan lalu dijalankan ulang. Dengan INSERT biasa dan tanpa key, apa yang terjadi?
   - [ ] Tidak ada, database mengabaikan duplikat
   - [x] Baris dari run pertama yang setengah jadi terduplikasi
   - [ ] Run kedua dilewati
   > Buat pemuatan idempoten: upsert berdasarkan key, atau hapus irisannya lalu masukkan lagi.
3. Kenapa membiarkan pemuatan inkremental tumpang tindih dengan sebelumnya?
   - [ ] Supaya lebih lambat
   - [x] Baris yang terlambat atau diubah dengan timestamp lebih lama ikut terambil, dan pemuatan idempoten membuat tumpang tindihnya tidak berbahaya
   - [ ] Karena watermark memang dirancang tidak andal
   > Tumpang tindih ditambah idempotensi adalah pertahanan umum terhadap data yang terlambat.
4. Kenapa menyimpan lapisan raw yang tidak pernah diedit?
   - [x] Ketika sebuah transformasi ternyata salah, semuanya bisa dibangun ulang dari data aslinya
   - [ ] Data mentah lebih cepat di-query
   - [ ] Dashboard membaca lapisan raw
   > Raw adalah catatan tentang apa yang benar-benar dikirim sumber.
<!-- /quiz -->
