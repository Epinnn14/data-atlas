---
title: Memilih grafik yang tepat
summary: Mulai dari pertanyaannya, bukan dari jenis grafik. Grafik mana yang menjawab pertanyaan perbandingan, perubahan dari waktu ke waktu, distribusi, hubungan, dan bagian dari keseluruhan, kenapa kebanyakan pie sebaiknya menjadi bar, dan membentuk ulang data dengan pivot table sebelum menggambar.
---

## Mulai dari pertanyaannya

Grafik adalah jawaban atas sebuah pertanyaan, digambar supaya mata menangkapnya lebih cepat daripada dari tabel. Tabel yang sama bisa menjawab beberapa pertanyaan, dan masing-masing butuh grafik yang berbeda:

| Pertanyaannya | Grafiknya |
| --- | --- |
| Bagaimana kategori-kategori dibandingkan? | bar chart, diurutkan, mulai dari nol |
| Bagaimana perubahannya dari waktu ke waktu? | line chart, waktu di sumbu horizontal |
| Bagaimana nilai-nilainya tersebar? | histogram atau box plot |
| Apakah dua ukuran bergerak bersama? | scatter plot |
| Berapa bagian setiap komponen dari keseluruhan? | bar chart yang diurutkan; pie hanya untuk dua atau tiga bagian |
| Di mana dalam grid dua kategori? | heatmap, seperti di tabel kohort |

<!-- viz: chart-choice -->

## Apa yang mudah dilihat mata

Orang membandingkan **posisi pada skala yang sama** dengan sangat akurat: ujung bar di sepanjang satu sumbu, titik di sebuah garis. Mereka lebih buruk dalam panjang tanpa garis dasar yang sama (bagian atas bar bertumpuk), lebih buruk lagi dalam sudut dan luas (potongan pie, gelembung), dan buruk dalam gradasi warna. Grafik yang menaruh perbandingan penting sebagai posisi lebih mudah dibaca dengan benar.

Itulah alasan di balik aturannya: bar diurutkan berdasarkan nilai agar urutannya terlihat, bar mulai dari nol karena panjangnya adalah pesannya, garis untuk waktu karena kemiringannya adalah pesannya. Line chart tidak harus mulai dari nol; bar chart harus.

## Membentuk ulang sebelum menggambar

Kebanyakan fungsi grafik ingin satu kolom per garis atau kelompok bar. Data tidy (satu baris per bulan dan kota) adalah bentuk yang tepat untuk analisis; untuk grafik dengan satu garis per kota kamu melakukan **pivot** menjadi lebar:

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
stores = pd.read_csv("stores.csv")

lines = orders[orders["status"] == "completed"].merge(items, on="order_id").merge(stores, on="store_id")
lines["revenue"] = lines["quantity"] * lines["unit_price"]
lines["month"] = lines["ordered_at"].dt.to_period("M").dt.to_timestamp()

wide = lines.pivot_table(index="month", columns="city", values="revenue", aggfunc="sum")
print(wide.head())
~~~

Medan menampilkan `NaN` sebelum Juni: tokonya belum ada. Itu berbeda dari bulan tanpa penjualan, di mana 0 adalah nilai yang benar. Untuk grafik ini penting: garis yang jatuh ke nol berarti "penjualan ambruk", celah berarti "belum ada toko". Isi dengan 0 hanya jika 0 memang benar.

## Lebih sedikit grafik, lebih jelas

Satu grafik, satu pesan. Jika sebuah grafik butuh satu paragraf untuk dijelaskan, mungkin itu sebenarnya dua grafik, atau sebuah tabel. Dan ketika nilai persis lebih penting daripada polanya (daftar harga, peringkat pendek), tabel yang rapi sering lebih baik daripada grafik apa pun.

<!-- exercise: monthly-wide | Pendapatan per bulan dan kota, siap digambar -->
Tulis `monthly_by_city(orders, items, stores)` yang mengembalikan DataFrame dengan satu baris per bulan (index: hari pertama bulan itu sebagai timestamp), satu kolom per kota toko, dan pendapatan pesanan selesai di setiap sel. Isi sel tanpa penjualan dengan 0, dan urutkan index-nya.

~~~checks
12 bulan kali 5 kota
Januari: Jakarta 709 000, Medan 0
semua sel dijumlahkan menjadi pendapatan setahun
bulan-bulannya berurutan
~~~

<!-- hint: Hanya pesanan selesai, lalu kolom `revenue` dan kolom `month` dengan `.dt.to_period("M").dt.to_timestamp()`. -->
<!-- hint: `pivot_table(index="month", columns="city", values="revenue", aggfunc="sum", fill_value=0)`. -->
<!-- /exercise -->

<!-- quiz -->
1. Grafik mana yang cocok untuk "bagaimana pendapatan berubah sepanjang tahun?"
   - [x] Line chart dengan bulan di sumbu horizontal
   - [ ] Pie chart pendapatan per bulan
   - [ ] Scatter plot
   > Perubahan dari waktu ke waktu adalah kemiringan, dan garis paling baik menunjukkan kemiringan.
2. Kenapa bar chart harus mulai dari nol?
   - [ ] Itu aturan library grafiknya
   - [x] Panjang bar adalah yang dibandingkan mata, dan sumbu yang dipotong membuat perbedaan kecil terlihat besar
   - [ ] Bar tidak bisa digambar dengan cara lain
   > Line chart boleh memperbesar sebuah rentang; bar tidak bisa tanpa menyesatkan.
3. Kenapa bar yang diurutkan biasanya lebih baik daripada pie untuk porsi?
   - [x] Orang membandingkan posisi di sepanjang satu sumbu jauh lebih akurat daripada sudut
   - [ ] Pie tidak bisa menampilkan persentase
   - [ ] Bar memakai ruang lebih sedikit
   > Pie cocok untuk dua atau tiga bagian; lebih dari itu bar chart yang diurutkan lebih jelas.
4. Toko baru tidak punya baris sebelum bulan pembukaannya. Apa isi selnya di tabel bulanan untuk line chart?
   - [ ] 0, supaya garisnya lengkap
   - [x] Kosong (hilang), supaya garisnya mulai saat toko dibuka
   - [ ] Rata-rata bulan lainnya
   > Nol berarti toko itu tidak menjual apa pun; kenyataannya toko itu belum ada.
<!-- /quiz -->
