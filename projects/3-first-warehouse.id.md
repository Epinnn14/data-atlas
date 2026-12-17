---
title: Proyek mini: warehouse pertama Kopi Kita
summary: Level 3 dirangkai menjadi satu. Bangun star schema kecil dari tabel sumber, jawab sebuah pertanyaan darinya, lindungi dengan tes data, dan siapkan peringatan kesegaran yang akan menangkap data Medan yang hilang sebulan lebih awal.
---

## Tugasnya

Sampai sekarang setiap analisis mulai dari tabel aplikasi. Kopi Kita menginginkan model analitis yang layak: tabel fakta yang dipakai semua orang, dimensi dengan deskripsi yang bersih, tes yang berjalan setelah setiap pemuatan, dan peringatan ketika data sebuah toko berhenti datang. Setiap langkah adalah satu script SQL; karena setiap run mulai dari data baru, setiap script membangun tabel yang dibutuhkannya.

<!-- exercise: build-star | Langkah 1: bangun star-nya dan pakai -->
Buat `dim_customer` dengan `customer_id`, `city`, dan `channel`, di mana channel yang hilang menjadi `'unknown'`. Buat `fact_sales` dengan grain satu produk dalam satu pesanan **selesai**, dengan `order_id`, `product_id`, `customer_id`, `store_id`, `sale_date` (sebuah DATE), `quantity`, dan `revenue`. Lalu jawab dari star-nya: pendapatan dan jumlah pelanggan berbeda per `channel` akuisisi, sebagai `channel`, `revenue`, dan `customers`, pendapatan tertinggi lebih dulu.

<!-- hint: `COALESCE(channel, 'unknown')` di dimensi berarti tidak ada laporan yang bisa melupakan channel yang tidak diketahui. -->
<!-- hint: Bangun `fact_sales` seperti di pelajaran star schema, lalu join ke `dim_customer`. -->
<!-- /exercise -->

Pelanggan walk-in membawa pendapatan terbesar, dan delapan pelanggan dengan channel tidak diketahui tetap membelanjakan hampir tiga juta: layak meminta toko mencatat channel-nya.

<!-- exercise: star-tests | Langkah 2: tes tabel faktanya -->
Bangun `fact_sales` seperti di langkah 1, lalu tulis satu query yang mengembalikan `test` dan `failures` untuk empat tes ini, dengan urutan ini:

1. `'unique_line'`: pasangan `(order_id, product_id)` yang muncul lebih dari sekali,
2. `'positive_quantity'`: baris dengan kuantitas 0 atau kurang,
3. `'customer_exists'`: baris yang `customer_id`-nya tidak ada di `customers`,
4. `'revenue_not_null'`: baris dengan pendapatan NULL.

<!-- hint: Satu scalar subquery per tes, ditumpuk dengan `UNION ALL`, seperti di pelajaran kualitas data. -->
<!-- /exercise -->

<!-- exercise: freshness-alert | Langkah 3: peringatan kesegaran -->
Data berakhir pada 2025-12-31. Kembalikan toko-toko yang pesanan terbarunya (status apa pun) **lebih dari 7 hari** lebih tua dari itu, dengan `city`, `area`, `newest_order` (sebuah DATE), dan `days_old`, yang paling tua lebih dulu.

<!-- hint: `date_diff('day', newest, DATE '2025-12-31')` menghitung harinya; syaratnya pada agregat, jadi tempatnya di `HAVING`. -->
<!-- /exercise -->

Medan tertinggal 33 hari; dengan peringatan ini berjalan setiap hari, seseorang akan menelepon toko itu di awal Desember alih-alih menemukan celahnya di tinjauan akhir tahun. Yogyakarta dan Kemang sedikit melewati ambang: minggu yang sepi atau sebuah masalah? Ambang disetel dengan pengalaman, per toko jika perlu.

<!-- quiz -->
1. Kenapa menaruh `COALESCE(channel, 'unknown')` di dimensi alih-alih di setiap laporan?
   - [x] Setiap laporan lalu mengelompokkan channel yang tidak diketahui dengan cara sama, dan tidak ada yang bisa melupakannya
   - [ ] Membuat tabelnya lebih kecil
   - [ ] Laporan tidak bisa memakai COALESCE
   > Keputusan yang dibuat di model berlaku di mana pun di hilir.
2. Peringatan kesegaran berbunyi untuk sebuah toko. Apa langkah pertama yang tepat?
   - [ ] Hapus data toko itu
   - [x] Tanyakan ke toko atau sistem sumber apakah datanya berhenti datang atau tokonya memang sepi
   - [ ] Naikkan ambangnya sampai berhenti berbunyi
   > Peringatan memulai penyelidikan; ambang disetel hanya setelah penyebabnya dipahami.
<!-- /quiz -->
