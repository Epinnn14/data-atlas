---
title: Menggambarkan data
summary: Pusat sebuah distribusi (mean, median, modus), sebarannya (rentang, standar deviasi, kuartil dan IQR), persentil, kemencengan dan outlier, serta kenapa satu angka tidak pernah cukup untuk menggambarkan sebuah kolom.
---

## Satu kolom, banyak angka

"Berapa pesanan yang khas di Kopi Kita?" terdengar seperti punya satu jawaban. Ternyata tidak, dan memilih angka mana yang dilaporkan adalah bagian dari pekerjaan analis. Hitung dulu nilai setiap pesanan:

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = (orders[orders["status"] == "completed"]
         .merge(items, on="order_id")
         .groupby("order_id")["value"].sum())
print(value.describe())
~~~

`describe()` memberi jumlah data, mean, standar deviasi, minimum, kuartil, dan maksimum dalam satu panggilan.

## Pusatnya

- **Mean** (rata-rata) adalah jumlah dibagi banyaknya data. Ia memakai setiap nilai, jadi satu pesanan raksasa menggesernya.
- **Median** adalah nilai tengah setelah diurutkan: separuh pesanan berada di bawahnya. Pesanan besar tidak menggesernya.
- **Modus** adalah nilai yang paling sering muncul, lebih berguna untuk kategori (metode pembayaran yang paling umum) daripada untuk jumlah uang.

Di sini mean sekitar 72 000 rupiah, tetapi median 60 000: beberapa pesanan besar (biji kopi kemasan, pesanan rombongan) menarik mean ke atas. Ketika mean dan median sangat berbeda, datanya **menceng** (skewed), dan median biasanya nilai "khas" yang lebih baik. Penghasilan, harga rumah, nilai pesanan, dan waktu di sebuah halaman semuanya menceng dengan cara yang sama.

<!-- viz: distribution -->

## Sebarannya

Dua kafe bisa punya rata-rata pesanan yang sama dengan pelanggan yang sangat berbeda. Sebaran mengukur seberapa jauh nilai-nilai dari pusatnya:

- **Rentang** adalah maksimum dikurangi minimum: sederhana, dan rusak oleh satu nilai ekstrem.
- **Standar deviasi** kira-kira adalah jarak khas dari mean. Satuannya sama dengan datanya.
- **Kuartil** membagi nilai yang sudah diurutkan menjadi empat bagian sama: Q1 (25%), median (50%), dan Q3 (75%). **Interquartile range**, IQR = Q3 − Q1, adalah lebar separuh bagian tengah, dan seperti median ia mengabaikan nilai ekstrem.

**Persentil** memperluas ide ini: persentil ke-90 adalah nilai yang tidak dilewati oleh 90% pesanan. Target layanan sering ditulis seperti ini ("90% pesanan siap dalam 6 menit"), karena rata-rata bisa terlihat baik padahal sepersepuluh pelanggan menunggu terlalu lama.

## Outlier

Aturan yang umum menyebut sebuah nilai **outlier** jika ia lebih dari 1,5 × IQR di bawah Q1 atau di atas Q3. Ini cara menemukan nilai yang layak dilihat, bukan aturan untuk menghapusnya. Outlier itu entah sebuah kesalahan (harga yang diketik dengan nol tambahan) atau baris paling menarik di tabel (perusahaan yang memesan kopi untuk satu kantor). Cari tahu yang mana sebelum melakukan apa pun.

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = orders[orders["status"] == "completed"].merge(items, on="order_id").groupby("order_id")["value"].sum()

q1, q3 = value.quantile([0.25, 0.75])
high = q3 + 1.5 * (q3 - q1)
print(f"Q1 {q1:,.0f}  Q3 {q3:,.0f}  upper fence {high:,.0f}")
print(value[value > high].sort_values(ascending=False).head())
~~~

## Selalu lihat bentuknya

Data yang sangat berbeda bisa punya mean dan standar deviasi yang sama. Sebelum memercayai angka ringkasan, buat histogram: sekali lihat sudah menunjukkan kemencengan, celah, dua puncak (mungkin dua jenis pelanggan yang tercampur), dan nilai yang mustahil. Pelajaran grafik ada di bagian berikutnya.

<!-- exercise: summary-numbers | Angka ringkasan -->
Tulis `summary(values)` yang menerima list atau Series berisi angka dan mengembalikan dictionary dengan kunci `"mean"`, `"median"`, `"q1"`, `"q3"`, dan `"iqr"`. Pakai metode kuantil bawaan pandas.

~~~checks
mengembalikan mean, median, q1, q3, dan iqr
[1, 2, 3, 4, 100]: mean 22, median 3, IQR 2
median dari jumlah data genap adalah rata-rata dua nilai tengah
~~~

<!-- hint: `s.quantile(0.25)` dan `s.quantile(0.75)` memberi Q1 dan Q3. -->
<!-- /exercise -->

<!-- exercise: find-outliers | Tandai outlier -->
Tulis `outliers(values)` yang mengembalikan list nilai di atas Q3 + 1,5 × IQR atau di bawah Q1 − 1,5 × IQR, dalam urutan aslinya.

~~~checks
menemukan nilai yang jauh di atas yang lain
menemukan nilai di kedua sisi, dalam urutan aslinya
mengembalikan list kosong jika tidak ada yang menonjol
nilai yang tepat di dalam batas bukan outlier
~~~

<!-- hint: Hitung Q1, Q3, dan IQR seperti di pelajaran, lalu simpan nilai di luar kedua batas dengan `|`. -->
<!-- /exercise -->

<!-- quiz -->
1. Rata-rata pesanan 72 000 dan median 60 000. Apa artinya?
   - [x] Distribusi menceng ke kanan: beberapa pesanan besar menarik mean ke atas
   - [ ] Kebanyakan pesanan di atas 72 000
   - [ ] Datanya punya kesalahan
   > Ketika mean jauh di atas median, ekor panjang di kanan adalah alasan yang biasa.
2. Ukuran sebaran mana yang tidak terpengaruh satu nilai ekstrem?
   - [ ] Rentang
   - [ ] Standar deviasi
   - [x] Interquartile range
   > IQR hanya melihat separuh bagian tengah data.
3. Apa yang sebaiknya kamu lakukan dengan sebuah outlier?
   - [ ] Hapus, karena merusak mean
   - [x] Cari tahu apakah itu kesalahan atau kasus nyata yang menarik sebelum memutuskan
   - [ ] Ganti dengan median
   > Aturan 1,5 × IQR menemukan kandidat; memutuskan apa itu butuh konteks.
4. Kenapa target layanan bisa memakai persentil ke-90 alih-alih mean?
   - [ ] Lebih mudah dihitung
   - [x] Ia menunjukkan seberapa buruk keadaan untuk sepersepuluh yang paling lambat, yang bisa disembunyikan rata-rata
   - [ ] Mean tidak bisa dihitung untuk waktu
   > Rata-rata yang baik bisa menyembunyikan ekor waktu tunggu yang sangat lama.
<!-- /quiz -->
