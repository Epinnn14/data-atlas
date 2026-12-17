---
title: Proyek mini: kenapa Desember turun?
summary: Level 2 dirangkai menjadi satu. Pendapatan turun 40% dari November ke Desember. Dengan pandas, bangun tabel per pesanan, bandingkan kedua bulan per kota, dan periksa apakah rata-rata pesanan berubah, lalu tulis jawaban yang dibutuhkan pemilik.
---

## Tugasnya

Dashboard Desember menunjukkan pendapatan turun 40% dibanding November, dan pemilik ingin tahu kenapa sebelum memutuskan apa pun. Kamu akan menjawab dalam tiga langkah dengan pandas, masing-masing sebuah fungsi, lalu menyimpulkan.

Ketiga langkah mulai dari file contoh, dimuat dengan `pd.read_csv` seperti di pelajaran analisis. Pendapatan hanya menghitung pesanan **selesai**.

<!-- exercise: order-table | Langkah 1: satu baris per pesanan -->
Tulis `order_values(orders, items)` yang mengembalikan DataFrame dengan **satu baris per pesanan selesai** dan kolom `order_id`, `customer_id`, `store_id`, `ordered_at`, dan `value` (jumlah `quantity * unit_price` dari item-itemnya).

~~~checks
546 pesanan selesai, masing-masing satu baris
lima kolom yang diminta
nilainya dijumlahkan menjadi pendapatan setahun, 39 239 000
~~~

<!-- hint: Jumlahkan dulu nilai item per `order_id`, lalu merge ke pesanan yang selesai. -->
<!-- /exercise -->

<!-- exercise: compare-cities | Langkah 2: November melawan Desember, per kota -->
Tulis `compare_months(ov, stores)` yang menerima tabel dari langkah 1 dan mengembalikan DataFrame dengan index `city` toko dan kolom `nov_orders`, `dec_orders`, `nov_revenue`, dan `dec_revenue` (November dan Desember 2025), ditambah `revenue_change`, Desember dikurangi November. Kota tanpa pesanan di sebuah bulan mendapat 0. Urutkan berdasarkan `revenue_change`, penurunan terbesar lebih dulu.

~~~checks
satu baris per kota dengan lima kolom
pesanan Jakarta dari 30 menjadi 18; Medan tanpa pesanan di Desember
perubahannya dijumlahkan menjadi penurunan 1 908 000
penurunan terbesar muncul lebih dulu
~~~

<!-- hint: Bangun setiap kolom sebagai Series yang dikelompokkan per kota untuk satu bulan, satukan dalam satu DataFrame, lalu `fillna(0)`. -->
<!-- hint: `ov["ordered_at"].dt.month == 11` memilih November. -->
<!-- /exercise -->

<!-- exercise: aov-check | Langkah 3: pesanan lebih sedikit, atau lebih kecil? -->
Pendapatan = pesanan × nilai rata-rata pesanan. Tulis `aov_by_month(ov)` yang mengembalikan Series dengan index nomor bulan (1 sampai 12) berisi nilai rata-rata pesanan, dibulatkan ke rupiah bulat. Lalu bandingkan November (11) dan Desember (12): apakah pelanggan memesan lebih jarang, atau berbelanja lebih sedikit per pesanan?

~~~checks
satu nilai per bulan
November 67 183, Desember 63 600
~~~

<!-- hint: Nilai rata-rata pesanan adalah mean dari `value` per bulan: `.mean().round()`. -->
<!-- /exercise -->

Rata-rata pesanan hanya turun sekitar 5%, sementara jumlah pesanan turun dari 71 menjadi 45. Penurunannya soal **pesanan yang lebih sedikit**, terpusat di Jakarta dan Medan, bukan soal keranjang yang lebih kecil. Itu mengarahkan pemilik ke pertanyaan yang tidak bisa dijawab data sendirian: apakah sebuah toko di Jakarta tutup sebagian bulan, apakah kasir Medan berhenti mengirim data, apakah sebuah promosi berakhir?

<!-- quiz -->
1. Pendapatan Desember turun 40%, pesanan turun 37%, dan rata-rata pesanan turun 5%. Apa pendorong utamanya?
   - [x] Pesanan yang lebih sedikit
   - [ ] Pesanan yang lebih kecil
   - [ ] Keduanya sama besar
   > Pendapatan = pesanan × rata-rata pesanan; jumlah pesanan bergerak jauh lebih besar.
2. Medan menunjukkan nol pesanan di Desember. Apa yang harus dilakukan analis sebelum melaporkannya sebagai keruntuhan?
   - [ ] Laporkan saja, datanya mengatakan nol
   - [x] Periksa apakah tokonya buka dan apakah datanya sampai, karena nol pesanan selama sebulan penuh itu tidak biasa
   - [ ] Isi Desember dengan angka November
   > Nol yang tiba-tiba sering kali masalah data. Tanyakan dulu sebelum menyimpulkan.
<!-- /quiz -->
