---
title: Proyek mini: tinjauan setahun Kopi Kita
summary: Level 1 dirangkai menjadi satu. Pemilik ingin empat angka untuk tinjauan 2025: angka utama, seberapa setia pelanggan, di mana funnel aplikasi bocor, dan peringkat toko. Setiap jawaban adalah satu query.
---

## Tugasnya

Pemilik Kopi Kita sedang menyiapkan tinjauan tahun 2025 dan mengirimimu empat pertanyaan. Setiap pertanyaan dijawab dengan satu query pada tabel yang sudah kamu kenal, dan masing-masing memakai bagian Level 1 yang berbeda: agregat, agregasi dua langkah dengan CTE, pengurutan menurut aturan bisnis, dan window function.

Pendapatan selalu berarti jumlah `quantity * unit_price` dari pesanan yang **selesai**.

<!-- exercise: headline | Langkah 1: angka utama -->
Kembalikan satu baris berisi:

- `orders`: jumlah pesanan selesai,
- `customers`: berapa pelanggan berbeda yang membuatnya,
- `revenue`: total pendapatan,
- `avg_order_value`: nilai rata-rata sebuah pesanan selesai, dibulatkan ke bilangan bulat.

Hati-hati dengan rata-ratanya: harus rata-rata **pesanan**, bukan rata-rata baris pesanan. Hitung dulu nilai setiap pesanan.

<!-- hint: CTE dengan satu baris per pesanan selesai beserta nilainya (dikelompokkan dengan `order_id` dan `customer_id`) membawa data ke grain yang tepat. -->
<!-- hint: Lalu empat agregat di atas CTE itu menjawab semuanya. -->
<!-- /exercise -->

<!-- exercise: loyalty | Langkah 2: apakah pelanggan kembali? -->
**Pelanggan berulang** punya dua pesanan selesai atau lebih. Kembalikan satu baris berisi `repeat_customers`, `customers` (semua yang punya minimal satu pesanan selesai), dan `repeat_pct`, persentase pelanggan berulang, dibulatkan ke satu desimal.

<!-- hint: Masukkan starter ke dalam CTE, lalu hitung di atasnya. -->
<!-- hint: `COUNT(*) FILTER (WHERE completed_orders >= 2)` menghitung pelanggan berulang; kalikan dengan `100.0` sebelum membagi. -->
<!-- /exercise -->

<!-- exercise: funnel | Langkah 3: di mana aplikasi kehilangan orang? -->
Tabel `events` mencatat setiap langkah pelanggan di aplikasi: `app_open`, `view_menu`, `add_to_cart`, `checkout`, `purchase`. Kembalikan satu baris per langkah berisi `step`, `events` (berapa event di langkah itu), dan `pct_of_previous`, jumlah event sebagai persentase dari langkah sebelumnya, dibulatkan ke satu desimal (NULL untuk langkah pertama). Barisnya harus mengikuti urutan funnel, bukan urutan abjad.

<!-- hint: Beri setiap langkah posisinya dengan `CASE` (app_open 1, purchase 5) lalu urutkan dengannya. -->
<!-- hint: `LAG(events) OVER (ORDER BY position)` adalah jumlah langkah sebelumnya. -->
<!-- /exercise -->

Penurunan terbesar adalah langkah tempat paling banyak orang pergi: di situlah tim aplikasi sebaiknya melihat lebih dulu.

<!-- exercise: league | Langkah 4: klasemen toko -->
Kembalikan satu baris per toko berisi `area`, `revenue`, `rank` (1 untuk pendapatan tertinggi, dengan `RANK()`), dan `share_pct`, bagian toko itu dari total pendapatan dalam persen, dibulatkan ke satu desimal. Urutkan berdasarkan `rank`.

<!-- hint: Pertama CTE berisi pendapatan setiap toko. -->
<!-- hint: `SUM(revenue) OVER ()` adalah total semua toko, di sebelah setiap baris. -->
<!-- /exercise -->

<!-- quiz -->
1. Kenapa nilai rata-rata pesanan dihitung dari CTE dengan satu baris per pesanan?
   - [x] Merata-ratakan baris pesanan memberi nilai rata-rata baris, yang lebih kecil daripada rata-rata pesanan
   - [ ] AVG tidak bisa dipakai setelah join
   - [ ] Untuk membuang pesanan yang dibatalkan
   > Grain sebuah rata-rata menentukan artinya. Bawa datanya ke satu baris per pesanan dulu.
2. Langkah funnel mana yang paling perlu diperhatikan lebih dulu?
   - [ ] Langkah pertama, karena event-nya paling banyak
   - [x] Langkah dengan persentase terendah terhadap langkah sebelumnya, tempat paling banyak orang keluar
   - [ ] Langkah terakhir, karena itu pembelian
   > Mata rantai terlemah yang paling banyak kehilangan pelanggan.
<!-- /quiz -->
