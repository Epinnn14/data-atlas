---
title: Dashboard, alat BI, dan menyampaikan cerita
summary: Merancang dashboard di sekitar satu pertanyaan dan beberapa angka yang dibandingkan, apa yang dilakukan alat BI seperti Power BI, Looker Studio, Tableau, dan Metabase, semantic layer yang menjaga metrik tetap konsisten, dan mengubah analisis menjadi cerita singkat dengan rekomendasi.
---

## Dashboard menjawab pertanyaan yang berulang

Laporan menjawab sebuah pertanyaan sekali. **Dashboard** menjawab pertanyaan yang sama setiap hari atau minggu, supaya orang bisa melihat kapan sesuatu berubah. Sebelum memilih satu grafik pun, tuliskan:

- **Siapa** yang melihatnya (manajer toko, pemilik, tim aplikasi) dan **kapan**.
- **Pertanyaan** yang dijawabnya, dalam satu kalimat: "Apakah toko-toko sesuai target bulan ini?"
- **Apa yang akan mereka lakukan** ketika sebuah angka terlihat buruk. Jika tidak ada, angka itu tidak perlu ada di sana.

<!-- viz: dashboard-sketch -->

Tata letaknya mengikuti dari situ:

1. **Beberapa angka kunci di atas**, masing-masing dengan pembanding: bulan lalu, bulan yang sama tahun lalu, atau target. "2,86 M" tidak mengatakan apa-apa; "2,86 M, −40% dibanding November" mengatakan sesuatu terjadi.
2. **Tren di bawahnya**: angka kunci dari waktu ke waktu.
3. **Rincian terakhir**: per toko, produk, atau channel, untuk mencari penyebab.
4. **Filter** untuk rentang tanggal, toko, dan kota, sehingga satu dashboard melayani banyak orang.

Usahakan muat dalam satu layar. Setiap grafik tambahan membuat yang penting lebih sulit ditemukan.

## Alat BI

Alat **business intelligence** (BI) terhubung ke database atau warehouse, menjalankan query, menggambar grafik, dan membagikan dashboard dengan kontrol akses. Yang umum adalah Power BI (Microsoft), Tableau (Salesforce), Looker dan Looker Studio (Google), serta Metabase dan Apache Superset yang open source. Harga dan gayanya berbeda, tetapi keterampilannya terbawa: model data yang bersih di bawahnya, ukuran yang didefinisikan sekali, dan aturan desain di atas. Analis biasanya menyiapkan tabel atau view yang tidy di SQL lebih dulu; alat BI cukup menjumlah dan menyaringnya.

## Semantic layer

Ketika setiap grafik menghitung "pendapatan" dengan rumusnya sendiri, dua grafik pada akhirnya akan berbeda. **Semantic layer** mendefinisikan ukuran (measure) dan dimensinya sekali, secara terpusat (pendapatan adalah `SUM(quantity * unit_price)` dari pesanan selesai; bisa dipecah per toko, produk, dan bulan), dan setiap dashboard memakai definisi itu. Power BI menyebutnya measure, Looker memakai LookML, dbt punya semantic layer sendiri. Dalam istilah SQL, ini adalah view atau model dari pelajaran tentang mengubah data, yang diberi nama bisnis.

Query di bawah adalah jenis tabel yang dibaca baris teratas sebuah dashboard: bulan terakhir, bulan sebelumnya, dan perubahannya.

~~~sql run
WITH monthly AS (
  SELECT date_trunc('month', o.ordered_at)::DATE AS month,
         SUM(i.quantity * i.unit_price) AS revenue,
         COUNT(DISTINCT o.order_id)     AS orders
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY 1
)
SELECT month,
       revenue,
       orders,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month)) / LAG(revenue) OVER (ORDER BY month), 1) AS revenue_change_pct
FROM monthly
ORDER BY month DESC
LIMIT 3;
~~~

## Dari analisis menjadi cerita

Hasil sebuah analisis adalah keputusan, jadi sajikan sebagai keputusan. Struktur yang berhasil di rapat, email, atau slide:

1. **Jawabannya dulu**: "Pendapatan turun 40% di bulan Desember: pesanan Jakarta turun dari 30 menjadi 18 dan Medan tidak menjual apa pun."
2. **Buktinya**: dua atau tiga grafik, masing-masing dengan judul yang menyatakan apa yang ditunjukkannya.
3. **Artinya**, dan seberapa yakin kamu: besar efeknya, catatannya, apa lagi yang bisa menjelaskannya.
4. **Rekomendasinya**: apa yang harus dilakukan, dan apa yang perlu diperiksa berikutnya.

Pengambil keputusan membaca kalimat pertama dan mungkin grafiknya. Taruh kesimpulannya di tempat yang akan mereka lihat, bukan di akhir tur melewati setiap query yang kamu jalankan.

<!-- exercise: kpi-header | Angka untuk bagian atas dashboard -->
Kembalikan satu baris untuk **Desember 2025** berisi `revenue` (pesanan selesai), `previous` (pendapatan November), dan `change_pct`, perubahannya dalam persen dibulatkan ke satu desimal.

<!-- hint: Hitung pendapatan per bulan di sebuah CTE, tambahkan `LAG(revenue) OVER (ORDER BY month) AS previous` di CTE kedua. -->
<!-- hint: Saring untuk Desember hanya di langkah terakhir: di langkah yang sama dengan LAG, penyaringnya akan membuang November sebelum LAG bisa melihatnya. -->
<!-- /exercise -->

<!-- quiz -->
1. Apa yang harus ada di samping setiap angka kunci di atas dashboard?
   - [ ] Pie chart
   - [x] Pembanding: periode lalu, tahun lalu, atau target
   - [ ] Query SQL-nya
   > Angka tanpa titik acuan tidak bisa memberi tahu siapa pun apakah keadaannya baik atau buruk.
2. Masalah apa yang diselesaikan semantic layer?
   - [x] Dashboard berbeda menghitung metrik yang sama dengan cara berbeda
   - [ ] Database yang lambat
   - [ ] Memilih warna
   > Ukuran yang didefinisikan sekali dihitung dengan cara yang sama di mana pun.
3. Bagaimana analisis singkat untuk pemilik sebaiknya dimulai?
   - [ ] Dengan sumber data dan query yang dipakai
   - [x] Dengan jawabannya dan apa artinya bagi mereka
   - [ ] Dengan grafik yang paling rumit
   > Pengambil keputusan mungkin hanya membaca kalimat pertama; taruh kesimpulannya di sana.
4. Kenapa menyaring Desember di langkah terakhir, setelah LAG?
   - [ ] LAG hanya bekerja pada Desember
   - [x] Penyaring di langkah yang sama berjalan sebelum window, sehingga November sudah hilang dan LAG mengembalikan NULL
   - [ ] Supaya query lebih cepat
   > WHERE dievaluasi sebelum window function di SELECT yang sama.
<!-- /quiz -->
