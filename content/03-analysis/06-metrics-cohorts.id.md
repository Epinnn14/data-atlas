---
title: Metrik, kohort, dan funnel
summary: Apa yang membuat metrik itu baik, metrik inti bisnis (pendapatan, pesanan, pelanggan aktif, nilai rata-rata pesanan, retensi, konversi), mendefinisikannya dengan tepat, tabel kohort yang menunjukkan apakah pelanggan bertahan, dan funnel.
---

## Metrik adalah definisi

"Berapa pelanggan aktif kita?" terdengar sederhana sampai kamu bertanya: aktif artinya apa? Memesan bulan ini? Membuka aplikasi? Dalam 30 hari terakhir atau bulan kalender? Termasuk pesanan yang dibatalkan? Dua analis dengan dua definisi akan melaporkan dua angka, dan sebuah rapat habis untuk berdebat mana yang benar.

Metrik yang baik punya:

- **definisi yang tepat** yang bisa dibaca siapa pun: "pelanggan dengan minimal satu pesanan selesai di bulan kalender itu";
- **grain dan jendela waktu**: per bulan, per toko, per channel;
- **alasan**: keputusan yang dibantunya. Angka yang tidak akan ditindaklanjuti siapa pun hanyalah hiasan.

Tim menuliskan definisi ini di satu tempat (katalog metrik, atau semantic layer di alat BI, dibahas di pelajaran dashboard), sehingga setiap laporan menghitungnya dengan cara yang sama.

## Metrik inti bisnis

| Metrik | Definisi di Kopi Kita |
| --- | --- |
| Pendapatan | jumlah `quantity * unit_price` dari pesanan selesai |
| Pesanan | jumlah pesanan selesai |
| Pelanggan aktif | pelanggan dengan pesanan selesai di periode itu |
| Nilai rata-rata pesanan (AOV) | pendapatan / pesanan |
| Pesanan per pelanggan | pesanan / pelanggan aktif |
| Tingkat konversi | pembelian / kunjungan yang bisa berujung pembelian |
| Retensi | bagian dari sekelompok pelanggan yang masih membeli setelah beberapa waktu |

Semuanya saling mengali: pendapatan = pelanggan aktif × pesanan per pelanggan × AOV. Ketika pendapatan turun, uraian ini menunjukkan bagian mana yang bergerak, dan itulah pertanyaan pertama di setiap tinjauan.

~~~sql run
WITH order_values AS (
  SELECT o.order_id,
         o.customer_id,
         date_trunc('quarter', o.ordered_at)::DATE AS quarter,
         SUM(i.quantity * i.unit_price) AS value
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY ALL
)
SELECT quarter,
       COUNT(DISTINCT customer_id)                      AS active_customers,
       ROUND(COUNT(*) / COUNT(DISTINCT customer_id), 2) AS orders_per_customer,
       ROUND(AVG(value))                                AS aov,
       SUM(value)                                       AS revenue
FROM order_values
GROUP BY quarter
ORDER BY quarter;
~~~

## Kohort: apakah pelanggan bertahan?

Total pelanggan aktif bisa tumbuh sementara setiap pelanggan pergi setelah sebulan, selama cukup banyak pelanggan baru yang datang. Untuk melihat loyalitas kamu mengikuti **kohort**: kelompok pelanggan yang mulai di periode yang sama, dilacak selama bulan-bulan sesudahnya.

<!-- viz: cohort-grid -->

Membangun tabel kohort butuh tiga langkah, masing-masing sebuah CTE:

1. Untuk setiap pelanggan, bulan pesanan selesai pertamanya: kohortnya.
2. Untuk setiap pesanan selesai, berapa bulan setelah bulan kohort pesanan itu terjadi (`date_diff('month', cohort, order_month)`).
3. Hitung pelanggan berbeda per kohort dan nomor bulan.

Hasilnya adalah tabel tidy dengan satu baris per kohort dan bulan; grafik atau pivot mengubahnya menjadi segitiga di atas.

## Funnel

**Funnel** menghitung berapa orang yang mencapai setiap langkah sebuah proses, seperti membuka aplikasi, melihat menu, menambah ke keranjang, checkout, dan membayar. Langkah dengan penurunan terbesar adalah tempat perbaikan paling bermanfaat. Kamu sudah membuat satu dari `events` di proyek Level 1.

Dua detail penting. Hitung **orang atau sesi**, bukan event, ketika satu orang bisa mengulang sebuah langkah. Dan pastikan langkahnya terjadi **berurutan** dan dalam jendela waktu tertentu; kalau tidak, seseorang yang membayar bulan lalu dan membuka aplikasi hari ini terlihat seperti konversi.

<!-- exercise: monthly-kpis | Tabel KPI bulanan -->
Kembalikan satu baris per bulan di 2025 berisi:

- `month`: hari pertama bulan itu, sebagai DATE,
- `orders`: pesanan selesai,
- `active_customers`: pelanggan berbeda dengan pesanan selesai,
- `revenue`: jumlah `quantity * unit_price`,
- `aov`: pendapatan per pesanan, dibulatkan ke bilangan bulat.

Urutkan berdasarkan `month`.

<!-- hint: Pertama CTE dengan satu baris per pesanan selesai beserta nilainya; menghitung pesanan setelah join item akan menghitung baris, bukan pesanan. -->
<!-- hint: AOV adalah rata-rata nilai pesanan: `ROUND(AVG(value))`. -->
<!-- /exercise -->

<!-- exercise: cohorts | Tabel kohort -->
Bangun tabel kohort pesanan selesai dalam bentuk panjang: `cohort_month` (bulan pesanan selesai pertama seorang pelanggan, sebagai DATE), `month_number` (0 untuk bulan itu, 1 untuk bulan berikutnya, dan seterusnya), dan `customers` (berapa pelanggan berbeda dari kohort itu yang memesan di bulan itu). Urutkan berdasarkan `cohort_month`, lalu `month_number`.

<!-- hint: Langkah 1 adalah starter-nya: bulan kohort setiap pelanggan. Taruh di sebuah CTE di samping CTE berisi bulan setiap pesanan selesai. -->
<!-- hint: Join keduanya lewat `customer_id`; `date_diff('month', cohort_month, order_month)` adalah nomor bulannya. -->
<!-- /exercise -->

<!-- quiz -->
1. Dua laporan menunjukkan jumlah "pelanggan aktif" yang berbeda untuk bulan yang sama. Apa penyebab yang paling mungkin?
   - [x] Keduanya memakai definisi aktif yang berbeda
   - [ ] Salah satu database rusak
   - [ ] Pelanggan aktif tidak bisa dihitung dengan andal
   > Tulis definisi metrik sekali dan hitung dengan cara yang sama di mana pun.
2. Pendapatan turun 10%. Jumlah pelanggan aktif tidak berubah. Ke mana kamu melihat berikutnya?
   - [ ] Tidak ke mana-mana, itu musiman
   - [x] Pesanan per pelanggan dan nilai rata-rata pesanan
   - [ ] Jumlah toko
   > Pendapatan = pelanggan aktif × pesanan per pelanggan × AOV; salah satu dari dua sisanya bergerak.
3. Apa yang ditunjukkan tabel kohort tetapi disembunyikan grafik pelanggan aktif bulanan?
   - [x] Apakah pelanggan terus membeli setelah mereka mulai, terpisah untuk setiap bulan mulai
   - [ ] Total pendapatan
   - [ ] Produk mana yang populer
   > Total yang tumbuh bisa menyembunyikan pelanggan yang semuanya cepat pergi, digantikan yang baru.
4. Di funnel yang dibangun dari event aplikasi, kenapa menghitung orang dan bukan event?
   - [ ] Event tidak bisa dihitung
   - [x] Satu orang bisa mengulang satu langkah berkali-kali, yang akan menggelembungkan langkah itu
   - [ ] Orang selalu lebih sedikit daripada event
   > Funnel bertanya berapa orang yang berhasil melewati setiap langkah.
<!-- /quiz -->
