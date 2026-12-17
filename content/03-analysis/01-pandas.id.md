---
title: pandas untuk yang sudah paham SQL
summary: DataFrame dan Series, membaca file CSV contoh dengan tipe yang benar, dan cara pandas untuk menyaring, memilih kolom, menambah kolom, mengelompokkan, join, dan mengurutkan, berdampingan dengan SQL yang sudah kamu kenal.
---

## Kenapa analis butuh keduanya

SQL adalah alat terbaik untuk mengambil data dari database. Analisis sering kali berjalan lebih jauh: statistik, uji, grafik, model, file yang dikirim rekan lewat email. Untuk itu, analis memuat data ke **pandas**, library Python untuk tabel. pandas juga berjalan di browsermu di sini; data contoh ada di folder kerja sebagai satu file CSV per tabel.

Pelajaran ini mengandaikan dasar Python (variabel, list, dictionary, fungsi). Jika itu masih baru, [codepedia](https://epinnn14.github.io/codepedia/) mengajarkannya lebih dulu.

## DataFrame dan Series

**DataFrame** adalah tabel: kolom bernama, masing-masing dengan satu tipe, dan sebuah **index** yang memberi label pada baris. Satu kolom saja adalah **Series**.

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
print(orders.shape)          # (baris, kolom)
print(orders.dtypes)         # tipe setiap kolom
print(orders.head(3))
~~~

`parse_dates` mengubah kolom teks menjadi timestamp sungguhan; tanpanya `ordered_at` tetap teks, dengan semua masalah dari pelajaran tentang tipe. Selalu periksa `dtypes` setelah memuat file: CSV tidak punya tipe, jadi pandas menebak.

## Pertanyaan yang sama, dengan pandas

<!-- viz: sql-pandas -->

Menyaring memakai **boolean mask**: perbandingan menghasilkan Series berisi `True`/`False`, dan `df[mask]` menyimpan baris yang `True`. Gabungkan syarat dengan `&` (dan), `|` (atau), `~` (bukan), dengan kurung di setiap syarat:

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
done = orders[(orders["status"] == "completed") & (orders["payment"].isin(["card", "cash"]))]
print(len(done), "completed card or cash orders")
print(done[["order_id", "ordered_at", "payment"]].head())
~~~

Mengelompokkan adalah `groupby` diikuti agregat. `.agg` memberi nama kolom hasil, seperti `AS` di SQL:

~~~python run
import pandas as pd

orders = pd.read_csv("orders.csv")
per_payment = (
    orders[orders["status"] == "completed"]
    .groupby("payment")
    .agg(orders=("order_id", "count"), customers=("customer_id", "nunique"))
    .sort_values("orders", ascending=False)
)
print(per_payment)
~~~

Join adalah `merge`, yang secara bawaan adalah inner join; `how="left"` memberi left join. Kolom baru berasal dari aritmetika pada seluruh kolom sekaligus, bukan loop per baris:

~~~python run
import pandas as pd

items = pd.read_csv("order_items.csv")
products = pd.read_csv("products.csv")
lines = items.merge(products, on="product_id")
lines["line_total"] = lines["quantity"] * lines["unit_price"]
print(lines.groupby("category")["line_total"].sum().sort_values(ascending=False))
~~~

Rangkaian method, satu per baris di dalam kurung, dibaca dari atas ke bawah seperti query SQL. Setiap langkah mengembalikan DataFrame baru, jadi kamu bisa menghentikan rangkaiannya di mana saja dan melihat hasilnya.

## Hal yang berbeda dari SQL

- **Index.** Setelah `groupby`, kunci grup menjadi index. `.reset_index()` mengembalikannya menjadi kolom saat kamu butuh tabel biasa.
- **Nilai hilang** adalah `NaN` (atau `NaT` untuk waktu, `<NA>` untuk beberapa tipe). `isna()` adalah `IS NULL` versi pandas, dan seperti SQL, kebanyakan agregat melewatinya.
- **Urutan.** DataFrame memang menyimpan urutan barisnya, tidak seperti tabel SQL. Tetap saja, urutkan secara eksplisit sebelum menampilkan "N teratas": urutan setelah merge atau groupby tidak selalu seperti yang kamu harapkan.
- **Salinan.** `df[mask]` memberi DataFrame baru. Mengubahnya nanti bisa memunculkan peringatan tentang mengisi nilai pada salinan; tulis `.copy()` setelah menyaring jika kamu akan menambah kolom.

<!-- exercise: city-revenue | Pendapatan per kota dengan pandas -->
Tulis `city_revenue(orders, items, stores)` yang mengembalikan **Series** berisi pendapatan pesanan **selesai** per kota toko: index-nya kota, nilainya jumlah `quantity * unit_price`, diurutkan dari tertinggi ke terendah.

~~~checks
mengembalikan Series dengan index kota
Jakarta mendapat 14 615 000 dan Medan 2 321 000
diurutkan dari tertinggi ke terendah
pesanan yang dibatalkan tidak dihitung
~~~

<!-- hint: `orders[orders["status"] == "completed"]`, lalu `.merge(items, on="order_id").merge(stores, on="store_id")`. -->
<!-- hint: Tambahkan kolom `quantity * unit_price`, lalu `groupby("city")[...].sum().sort_values(ascending=False)`. -->
<!-- /exercise -->

<!-- exercise: payment-counts | Pesanan selesai per metode pembayaran -->
Tulis `completed_by_payment(orders)` yang mengembalikan Series berisi jumlah pesanan **selesai** per `payment`, yang paling sering dipakai lebih dulu.

~~~checks
hanya menghitung pesanan selesai: 240 lewat QRIS
metode yang paling sering dipakai muncul lebih dulu
~~~

<!-- hint: Saring dulu, lalu `groupby("payment").size()`, lalu `.sort_values(ascending=False)`. -->
<!-- /exercise -->

<!-- quiz -->
1. Apa yang dilakukan `orders[orders["status"] == "completed"]`?
   - [x] Menyimpan baris yang mask-nya True, seperti WHERE di SQL
   - [ ] Mengubah setiap status menjadi completed
   - [ ] Mengembalikan True atau False
   > Perbandingannya membuat Series boolean, dan mengindeks dengannya menyimpan baris yang cocok.
2. Kenapa menulis `(a == 1) & (b == 2)` dengan kurung?
   - [ ] Kurung membuatnya lebih cepat
   - [x] `&` mengikat lebih kuat daripada `==` di Python, jadi tanpa kurung ekspresinya berarti lain
   - [ ] `&` hanya bekerja pada string
   > Python mengevaluasi & sebelum ==, jadi setiap perbandingan butuh kurungnya sendiri.
3. Setelah `orders.groupby("payment").size()`, di mana metode pembayarannya?
   - [x] Di index Series hasilnya
   - [ ] Di kolom bernama payment
   - [ ] Dibuang
   > Kunci grup menjadi index; reset_index() mengembalikannya menjadi kolom.
4. Kenapa memberikan `parse_dates=["ordered_at"]` ke `read_csv`?
   - [ ] Untuk mengurutkan baris berdasarkan tanggal
   - [x] CSV tidak punya tipe; tanpanya kolom tetap teks dan operasi tanggal tidak berjalan
   - [ ] Untuk membuang tanggal yang hilang
   > Periksa dtypes setelah setiap pemuatan: pandas menebak, dan teks yang mirip tanggal tetaplah teks.
<!-- /quiz -->
