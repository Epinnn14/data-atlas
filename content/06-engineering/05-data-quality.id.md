---
title: Kualitas data, tes, dan analytics engineering
summary: Dimensi kualitas data, tes data yang ditulis sebagai query yang mengembalikan baris gagal, tes yang wajib dimiliki setiap model, pemeriksaan kesegaran (freshness), data contract, dan bagaimana dbt membawa praktik software ke SQL.
---

## Data yang salah lebih buruk daripada tidak ada data

Dashboard yang mati akan disadari. Dashboard dengan angka yang salah akan dipakai. Pekerjaan kualitas data memastikan yang kedua jarang terjadi dan cepat ketahuan, sebelum keputusan diambil berdasarkan angka itu.

Kualitas punya beberapa **dimensi**, dan masing-masing gagal dengan cara berbeda:

- **Kelengkapan**: apakah ada nilai atau baris yang hilang? (pelanggan tanpa kota, toko yang berhenti mengirim)
- **Keunikan**: apakah ada baris yang terduplikasi? (pesanan yang dimuat dua kali)
- **Validitas**: apakah nilainya mengikuti aturan? (status di luar daftar yang diizinkan, kuantitas negatif)
- **Konsistensi**: apakah data yang terkait saling cocok? (pesanan untuk toko yang tidak ada)
- **Ketepatan waktu**: apakah datanya segar? (pesanan terbaru sudah sebulan)
- **Akurasi**: apakah cocok dengan kenyataan? (yang tersulit: butuh pembanding dengan sumber atau dunia nyata)

## Tes adalah query yang mengembalikan baris gagal

Konvensi yang paling sederhana dan paling banyak dipakai: tulis setiap aturan sebagai query yang mengembalikan baris yang **melanggarnya**. Nol baris berarti tesnya lulus; baris apa pun adalah bukti tentang apa yang salah.

<!-- viz: quality-checks -->

~~~sql run
-- unik: tidak ada id pesanan yang muncul dua kali
SELECT order_id, COUNT(*) AS copies
FROM orders
GROUP BY order_id
HAVING COUNT(*) > 1;
~~~

~~~sql run
-- kesegaran: berapa umur pesanan terbaru setiap toko, di akhir data?
SELECT s.city, s.area,
       MAX(o.ordered_at)::DATE AS newest_order,
       date_diff('day', MAX(o.ordered_at)::DATE, DATE '2025-12-31') AS days_old
FROM stores AS s
LEFT JOIN orders AS o ON o.store_id = s.store_id
GROUP BY s.city, s.area
ORDER BY days_old DESC;
~~~

Query kedua menemukan apa yang dicurigai analisis Desember: pesanan terbaru Medan berasal dari 28 November. Tes kesegaran dengan ambang beberapa hari akan membunyikan peringatan sebulan lebih awal.

## Tes yang wajib dimiliki setiap model

Empat tes ini mencakup sebagian besar masalah, dan alat-alat membuatnya dari satu baris konfigurasi:

1. **unique** pada primary key,
2. **not_null** pada key dan kolom yang harus selalu terisi,
3. **accepted_values** untuk kolom dengan daftar tetap (status, pembayaran),
4. **relationships**: setiap nilai foreign key ada di tabel yang ditunjuknya.

Tambahkan **freshness** pada setiap sumber, dan beberapa aturan bisnis (pendapatan tidak pernah negatif, item sebuah pesanan ada). Jalankan tes setelah setiap pemuatan, dan hentikan pipeline ketika tes penting gagal.

## Analytics engineering dan dbt

**dbt** (data build tool) membawa praktik rekayasa software ke SQL warehouse, dan bersamanya pekerjaan **analytics engineer**. Dalam proyek dbt:

- setiap model adalah sebuah `SELECT` di file-nya sendiri; dbt mengubahnya menjadi tabel atau view, dengan urutan yang benar, dengan membaca rujukan `ref('stg_orders')` antar model (DAG dari pelajaran orkestrasi, dibangunkan untukmu);
- tes dideklarasikan di samping modelnya (`unique`, `not_null`, `accepted_values`, `relationships`, ditambah tes SQL buatanmu);
- dokumentasi dan graf lineage dibuat dari proyeknya;
- semuanya tinggal di Git, ditinjau lewat pull request, dan berjalan di CI, seperti kode aplikasi.

## Data contract

Banyak masalah kualitas berawal di hulu: tim aplikasi mengganti nama sebuah kolom, lalu pipeline rusak atau, lebih buruk, mengisinya dengan NULL. **Data contract** adalah kesepakatan antara penghasil data dan penggunanya tentang skema, arti, dan kesegaran sebuah dataset, yang diperiksa otomatis, sehingga perubahan yang merusak ketahuan saat dibuat, bukan saat dashboard menjadi salah.

<!-- exercise: test-suite | Satu set tes dalam satu query -->
Tulis satu query yang menjalankan empat tes pada `orders` dan mengembalikan satu baris per tes dengan kolom `test` dan `failures` (jumlah baris yang melanggarnya), dengan urutan ini:

1. `'unique_order_id'`: id pesanan yang muncul lebih dari sekali,
2. `'not_null_customer_id'`: pesanan tanpa pelanggan,
3. `'accepted_status'`: pesanan yang statusnya bukan `completed`, `cancelled`, atau `refunded`,
4. `'store_exists'`: pesanan yang `store_id`-nya tidak ada di `stores`.

<!-- hint: Tulis setiap tes sebagai scalar subquery yang menghitung baris gagal, lalu tumpuk keempat baris dengan `UNION ALL`. -->
<!-- hint: `UNION ALL` menyimpan baris sesuai urutan penulisannya. -->
<!-- /exercise -->

<!-- quiz -->
1. Sebuah toko berhenti mengirim data sebulan lalu. Dimensi kualitas mana yang rusak, dan tes mana yang menangkapnya?
   - [x] Ketepatan waktu; tes kesegaran pada pesanan terbaru per toko
   - [ ] Keunikan; tes unique
   - [ ] Validitas; accepted values
   > Tes kesegaran membandingkan timestamp terbaru dengan keterlambatan yang diharapkan.
2. Apa yang dikembalikan tes data berbentuk query ketika datanya baik?
   - [ ] TRUE
   - [x] Nol baris
   - [ ] Seluruh tabel
   > Baris yang dikembalikannya adalah bukti tentang apa yang melanggar aturan.
3. Apa yang diberikan `ref('stg_orders')` di dbt selain nama tabel?
   - [ ] SQL yang lebih cepat
   - [x] Dependensi antar model, sehingga dbt membangunnya dengan urutan benar dan menggambar lineage-nya
   - [ ] Pembersihan data otomatis
   > DAG-nya diturunkan dari rujukan-rujukan itu.
4. Tim aplikasi mengganti nama kolom dan pipeline diam-diam memuat NULL. Apa yang mencegahnya?
   - [x] Data contract yang diperiksa otomatis ketika penghasil data mengubah skemanya
   - [ ] Warehouse yang lebih besar
   - [ ] Menjalankan pipeline lebih sering
   > Contract memindahkan pemeriksaan ke tempat perubahan dibuat.
<!-- /quiz -->
