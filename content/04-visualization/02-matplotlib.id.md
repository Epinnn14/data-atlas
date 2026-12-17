---
title: Menggambar grafik yang jelas dengan matplotlib
summary: Model figure dan axes di matplotlib, line chart, bar, histogram, dan scatter pada data contoh, serta kebiasaan yang mengubah grafik bawaan menjadi grafik yang jelas: mengurutkan, garis dasar nol, label langsung, satu sorotan, dan judul yang menyatakan temuannya.
---

## Figure dan axes

matplotlib adalah library yang dipakai untuk menggambar kebanyakan grafik Python, termasuk `.plot()` milik pandas. Modelnya punya dua objek: **figure** adalah seluruh gambar, dan **axes** adalah satu grafik di dalamnya, dengan sumbu x dan y sendiri. Buat keduanya, gambar pada axes, lalu tampilkan figure-nya:

~~~python run
import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
done = orders[orders["status"] == "completed"]
per_month = done.groupby(done["ordered_at"].dt.to_period("M").dt.to_timestamp()).size()

fig, ax = plt.subplots(figsize=(7, 3.5))
ax.plot(per_month.index, per_month.values, marker="o")
ax.set_title("Completed orders grew until August, then dipped")
ax.set_ylabel("orders")
ax.set_ylim(0, None)
plt.show()
~~~

Memanggil method pada `ax` (alih-alih jalan pintas `plt.plot`) tetap berjalan saat sebuah figure punya beberapa grafik, jadi itu kebiasaan yang baik sejak awal.

## Empat grafik yang paling sering kamu gambar

~~~python run
import pandas as pd
import matplotlib.pyplot as plt

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = orders[orders["status"] == "completed"].merge(items, on="order_id").groupby("order_id")["value"].sum()
hour = orders.set_index("order_id").loc[value.index, "ordered_at"].dt.hour

fig, axes = plt.subplots(1, 2, figsize=(9, 3.2))
axes[0].hist(value / 1000, bins=25)
axes[0].set_title("Most orders are under 100k")
axes[0].set_xlabel("order value (thousand rupiah)")
axes[1].scatter(hour, value / 1000, alpha=0.4)
axes[1].set_title("Order value by hour of day")
axes[1].set_xlabel("hour")
fig.tight_layout()
plt.show()
~~~

`hist` untuk distribusi, `scatter` untuk dua ukuran, `plot` untuk garis dari waktu ke waktu, dan `bar` atau `barh` untuk kategori. `barh` (horizontal) adalah pilihan yang lebih baik ketika nama kategorinya panjang, seperti nama produk: tetap terbaca tanpa diputar.

## Dari bawaan menjadi jelas

<!-- viz: chart-makeover -->

Pengaturan bawaan menggambar datanya; ia tidak menyampaikan maksudnya. Lima kebiasaan ini yang melakukannya:

1. **Urutkan** bar berdasarkan nilai, kecuali kategorinya punya urutan alami (bulan, ukuran).
2. **Mulai bar dari nol.**
3. **Beri label langsung**: nilai di ujung setiap bar, nama di samping setiap garis, alih-alih legenda yang harus dicari mata.
4. **Sorot satu hal**: satu warna untuk bar atau garis yang menjadi pesannya, abu-abu untuk sisanya.
5. **Sebutkan temuannya di judul**: "Biji kopi menghasilkan dua kali lipat minuman mana pun" alih-alih "Pendapatan per produk".

Dan buang yang tidak membawa data: garis grid tebal, bingkai, efek 3D, warna berbeda untuk setiap bar.

<!-- exercise: clear-bars | Bar chart yang jelas -->
Tulis `bar_chart(values, title)` yang menerima Series pandas (index: nama, nilai: angka) dan mengembalikan `(fig, ax)` dengan:

- satu bar **horizontal** per item, **yang terbesar di atas**,
- sumbu x mulai dari 0,
- judul yang diberikan,
- bar terbesar berwarna `"#0f6b6b"` dan setiap bar lainnya `"#bbbbbb"`.

~~~checks
satu bar horizontal per item
bar terbesar di atas, diurutkan di bawahnya
sumbunya mulai dari 0 dan judulnya terpasang
hanya bar terbesar yang disorot
~~~

<!-- hint: `barh` menggambar item pertama di bawah, jadi urutkan nilainya dari kecil ke besar: yang terbesar lalu berada di atas. -->
<!-- hint: Buat list warna, semuanya `"#bbbbbb"` kecuali yang terakhir, lalu berikan sebagai `color=`. -->
<!-- /exercise -->

<!-- quiz -->
1. Di matplotlib, apa itu axes?
   - [ ] Garis x dan y saja
   - [x] Satu grafik di dalam figure, dengan sumbu, data, dan labelnya sendiri
   - [ ] Seluruh file gambar
   > Sebuah figure bisa memuat beberapa axes; kamu menggambar pada masing-masing dengan method-nya.
2. Kenapa memakai `barh` untuk nama produk?
   - [x] Label panjang tetap terbaca tanpa diputar
   - [ ] Bar horizontal lebih akurat
   - [ ] barh mengurutkan secara otomatis
   > Teks yang diputar lambat dibaca; bar horizontal memberi ruang untuk nama.
3. Judul mana yang paling membantu pembaca?
   - [ ] Pendapatan per produk
   - [x] Biji kopi menghasilkan dua kali lipat minuman mana pun
   - [ ] Grafik 3
   > Judul yang menyatakan temuan memberi tahu pembaca apa yang harus dilihat.
4. Kenapa menyorot satu bar dan membuat sisanya abu-abu?
   - [ ] Untuk menghemat tinta warna
   - [x] Itu mengarahkan mata ke item yang menjadi pesannya
   - [ ] matplotlib hanya bisa memakai dua warna
   > Warna harus membawa makna; satu aksen membuat maksudnya menonjol.
<!-- /quiz -->
