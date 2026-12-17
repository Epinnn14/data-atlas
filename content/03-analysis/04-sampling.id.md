---
title: Sampel, ketidakpastian, dan interval kepercayaan
summary: Kenapa angka yang dihitung dari sampel itu tidak pasti, standard error dan bagaimana ia mengecil dengan data lebih banyak, interval kepercayaan serta apa yang dimaksud dan tidak dimaksudnya, dan bootstrap ketika rumusnya tidak cocok.
---

## Setiap angka punya margin

Kopi Kita bertanya kepada 60 pelanggan berapa yang mau mereka bayar untuk minuman baru dan mendapat rata-rata 31 000 rupiah. Tanyakan ke 60 pelanggan lain dan rata-ratanya akan berbeda. Angka yang dihitung dari **sampel** memperkirakan angka tentang seluruh **populasi**, dan ia datang bersama ketidakpastian. Analis yang melaporkan "31 000" tanpa menyebut seberapa yakin hanya melaporkan setengah jawaban.

## Standard error

Sebaran jawaban individu adalah standar deviasi, $s$. Ketidakpastian **rata-ratanya** jauh lebih kecil, dan mengecil seiring sampel membesar:

<!-- formula: Standard error rata-rata -->
$$\mathrm{SE} = \frac{s}{\sqrt{n}}$$

Karena akar kuadrat, data empat kali lebih banyak membuat ketidakpastian menjadi separuh. Karena itulah naik dari 100 ke 400 jawaban layak dilakukan, dan naik dari 10 000 ke 40 000 jarang layak.

## Interval kepercayaan

Untuk rata-rata dari sampel yang cukup besar, **interval kepercayaan** 95% adalah

<!-- formula: Interval kepercayaan 95% untuk rata-rata -->
$$\bar x \pm 1.96 \cdot \frac{s}{\sqrt{n}}$$

~~~python run
import math
import pandas as pd

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = orders[orders["status"] == "completed"].merge(items, on="order_id").groupby("order_id")["value"].sum()

sample = value.sample(50, random_state=1)
mean, sd, n = sample.mean(), sample.std(), len(sample)
half = 1.96 * sd / math.sqrt(n)
print(f"sample of {n}: {mean:,.0f} ± {half:,.0f}  ->  [{mean - half:,.0f}, {mean + half:,.0f}]")
print(f"all {len(value)} orders: {value.mean():,.0f}")
~~~

Arti "95%" itu halus. Metodenya menghasilkan interval yang memuat nilai sebenarnya pada 95% sampel. Untuk satu interval tertentu, nilai sebenarnya ada di dalam atau tidak; kamu tidak tahu yang mana. Ambil banyak sampel dan perhatikan:

<!-- viz: ci-sampling -->

Dua aturan praktis mengikutinya. Jika dua interval banyak tumpang tindih, data tidak menunjukkan perbedaan yang jelas antara kedua kelompok. Dan interval yang terlalu lebar untuk memutuskan apa pun berarti kamu butuh data lebih banyak, bukan statistik yang berbeda.

## Bootstrap

Rumus di atas mengandaikan rata-rata dari sampel yang cukup besar. Untuk median, rasio, atau sampel kecil yang menceng, ada metode sederhana dan umum: **bootstrap**. Anggap sampel sebagai pengganti populasi, ambil banyak sampel baru darinya **dengan pengembalian**, hitung statistiknya setiap kali, lalu ambil 95% bagian tengah hasilnya sebagai interval.

~~~python run
import numpy as np
import pandas as pd

orders = pd.read_csv("orders.csv")
items = pd.read_csv("order_items.csv")
items["value"] = items["quantity"] * items["unit_price"]
value = orders[orders["status"] == "completed"].merge(items, on="order_id").groupby("order_id")["value"].sum()
sample = value.sample(50, random_state=1).to_numpy()

rng = np.random.default_rng(0)
medians = [np.median(rng.choice(sample, size=len(sample), replace=True)) for _ in range(2000)]
lo, hi = np.percentile(medians, [2.5, 97.5])
print(f"median {np.median(sample):,.0f}, 95% bootstrap interval [{lo:,.0f}, {hi:,.0f}]")
~~~

Seed acak yang tetap (`default_rng(0)`) membuat hasilnya bisa diulang, yang penting ketika seseorang memeriksa pekerjaanmu.

## Sampel yang berbohong

Tidak ada rumus yang bisa memperbaiki sampel yang tidak mewakili. Pelanggan yang menjawab survei di aplikasi adalah yang memakai aplikasi; pelanggan yang menulis ulasan adalah yang sangat puas dan yang sangat marah. Margin of error hanya mengukur kesalahan **acak**. Tanyakan dulu siapa yang bisa masuk ke sampel, dan siapa yang tidak.

<!-- exercise: mean-ci | Interval 95% untuk rata-rata -->
Tulis `mean_ci(values)` yang mengembalikan tuple `(low, high)`: interval kepercayaan 95% untuk rata-rata, dengan $\bar x \pm 1.96 \cdot s / \sqrt{n}$ memakai standar deviasi sampel ($n - 1$ sebagai penyebut, bawaan pandas).

~~~checks
[20, 25, 30, 35, 40] menghasilkan 30 ± 6,93
data empat kali lipat membuat lebarnya separuh
~~~

<!-- hint: `s.std()` sudah membagi dengan n − 1. Setengah lebarnya adalah `1.96 * s.std() / math.sqrt(len(s))`. -->
<!-- /exercise -->

<!-- exercise: bootstrap | Interval bootstrap untuk median -->
Tulis `bootstrap_median_ci(values, n_boot=2000, seed=0)` yang mengembalikan `(low, high)`, persentil ke-2,5 dan ke-97,5 dari median `n_boot` sampel ulang. Pakai `rng = np.random.default_rng(seed)` dan `rng.choice(values, size=len(values), replace=True)` untuk setiap sampel ulang, dalam sebuah loop, supaya hasilnya cocok dengan tes.

~~~checks
cocok dengan bootstrap yang memakai seed sama
intervalnya memuat median sampel
~~~

<!-- hint: Buat list median dalam loop sebanyak `n_boot` putaran, lalu `np.percentile(medians, [2.5, 97.5])`. -->
<!-- /exercise -->

<!-- quiz -->
1. Ukuran sampel kamu jadikan empat kali lipat. Apa yang terjadi pada standard error rata-rata?
   - [ ] Dibagi empat
   - [x] Menjadi separuh
   - [ ] Tetap sama
   > SE = s / √n, dan √4 = 2.
2. Pernyataan mana tentang satu interval kepercayaan 95% yang benar?
   - [ ] Ada peluang 95% rata-rata sebenarnya berada di dalam interval ini
   - [x] Metodenya memberi interval yang memuat rata-rata sebenarnya pada 95% sampel
   - [ ] 95% data berada di dalam interval
   > 95% itu menggambarkan metodenya atas banyak sampel, bukan datanya dan bukan satu interval.
3. Kapan bootstrap sangat berguna?
   - [x] Untuk statistik seperti median, ketika tidak ada rumus sederhana yang cocok
   - [ ] Ketika sampelnya adalah seluruh populasi
   - [ ] Untuk memperbaiki sampel yang bias
   > Ia berlaku untuk hampir semua statistik, tetapi tidak bisa memperbaiki sampel yang tidak mewakili.
4. Survei yang hanya ditampilkan di aplikasi menemukan 90% pelanggan menyukai aplikasinya. Apa masalah utamanya?
   - [ ] Margin of error-nya terlalu besar
   - [x] Sampelnya hanya berisi pengguna aplikasi, jadi tidak mewakili semua pelanggan
   - [ ] 90% terlalu tinggi untuk benar
   > Bias seleksi tidak diukur oleh interval kepercayaan mana pun.
<!-- /quiz -->
