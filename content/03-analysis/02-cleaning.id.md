---
title: Membersihkan data dengan pandas
summary: Menemukan dan menangani nilai hilang, membuang duplikat, memperbaiki tipe, membersihkan teks dengan method .str, dan menjadikan pembersihan satu fungsi yang bisa dijalankan lagi untuk file bulan depan.
---

## Sebagian besar pekerjaan adalah membersihkan

Survei terhadap analis terus menemukan hal yang sama: menyiapkan data memakan waktu lebih lama daripada menganalisisnya. Ekspor di `raw_customers.csv` adalah contoh yang khas. Sebelum memercayai satu angka pun darinya, kamu harus menemukan apa yang salah:

~~~python run
import pandas as pd

raw = pd.read_csv("raw_customers.csv", dtype=str)
print(raw.head(8))
print()
print(raw.isna().sum())                       # nilai hilang per kolom
print("duplicate rows:", raw.duplicated().sum())
print(raw["city"].value_counts())
~~~

`dtype=str` menjaga setiap kolom tetap teks, seperti saat datang; kalau tidak, pandas akan menebak, dan nomor telepon seperti `0812...` kehilangan nol di depannya.

## Nilai yang hilang

`isna()` menemukannya; lalu ada tiga pilihan yang jujur, dan pilihannya bergantung pada pertanyaan:

- **Buang** barisnya (`dropna`) jika jumlahnya sedikit, hilangnya acak, dan kolom itu penting untuk analisis ini.
- **Isi** (`fillna`) dengan nilai yang jelas-jelas sebuah nilai: `"unknown"` untuk kategori, 0 hanya jika hilang memang berarti nol.
- **Biarkan**, lalu laporkan berapa banyaknya. Sering kali inilah jawaban yang tepat untuk analisis.

<!-- viz: missing-values -->

Jangan pernah mengisi angka yang hilang dengan rata-rata hanya supaya kolomnya lengkap: itu mengarang data, memperkecil sebaran, dan menyembunyikan masalahnya.

Tanda pengganti seperti `"-"`, `"n/a"`, atau `""` adalah nilai hilang yang menyamar. Ubah dulu menjadi nilai hilang yang sebenarnya: `df["phone"].replace({"-": None, "": None})`.

## Duplikat

`duplicated()` menandai baris yang persis mengulang baris sebelumnya; `drop_duplicates()` membuangnya. Sering kali duplikat tidak persis sama: pelanggan yang sama dua kali dengan spasi berbeda di namanya. Tentukan apa yang membuat sebuah baris dianggap hal yang sama, biasanya key-nya, lalu berikan: `drop_duplicates(subset=["customer_id"])`.

## Teks dan tipe

Accessor `.str` menerapkan fungsi teks ke setiap nilai sebuah kolom:

~~~python run
import pandas as pd

raw = pd.read_csv("raw_customers.csv", dtype=str)
city = raw["city"].str.strip().str.title().replace({"Jkt": "Jakarta"})
print(city.value_counts())
~~~

Tipe diperbaiki dengan `astype` untuk kolom yang bersih, dan dengan `pd.to_numeric(..., errors="coerce")` serta `pd.to_datetime(..., errors="coerce")` yang pemaaf untuk kolom yang berantakan; `"coerce"` mengubah yang tidak bisa dikonversi menjadi nilai hilang, seperti `TRY_CAST` di SQL. Jika tanggal datang dalam dua format, ubah setiap format lalu gabungkan:

~~~python run
import pandas as pd

raw = pd.read_csv("raw_customers.csv", dtype=str)
iso = pd.to_datetime(raw["signup_date"], format="%Y-%m-%d", errors="coerce")
dmy = pd.to_datetime(raw["signup_date"], format="%d/%m/%Y", errors="coerce")
signup = iso.fillna(dmy)
print(signup.isna().sum(), "rows without a date")
print(signup.min(), signup.max())
~~~

## Jadikan fungsi

Pembersihan yang sekali kamu kerjakan secara manual akan dibutuhkan lagi bulan depan. Taruh setiap langkah di satu fungsi yang menerima tabel mentah dan mengembalikan tabel yang bersih. Fungsi itu mendokumentasikan keputusanmu, dan saat ekspor berikutnya datang, membersihkannya cukup satu baris.

<!-- exercise: clean-customers | Bersihkan ekspor pelanggan -->
Tulis `clean_customers(raw)` yang menerima ekspor mentah (semuanya teks) dan mengembalikan DataFrame baru dengan:

- `customer_id` sebagai bilangan bulat, dan **satu baris per pelanggan** (buang id yang berulang, simpan yang pertama),
- `city` tanpa spasi di ujung, ditulis dengan huruf awal kapital (`"Surabaya"`), dan `"jkt"` menjadi `"Jakarta"`,
- `signup_date` sebagai datetime, dari `2025-03-14` maupun `14/03/2025`; yang kosong tetap kosong,
- `phone` dengan `"-"` dan nilai kosong menjadi hilang, serta `+62` di depan diganti `0`.

Biarkan kolom `name` apa adanya. Input-nya tidak boleh berubah.

~~~checks
satu baris per pelanggan: 40 baris, id bilangan bulat
lima nama kota yang bersih, jkt menjadi Jakarta
kedua format tanggal menjadi datetime
tanda pengganti menjadi hilang dan +62 menjadi 0
tabel mentahnya tidak berubah
~~~

<!-- hint: Bekerja pada `raw.copy()`. Ubah id dengan `astype(int)`, lalu `drop_duplicates(subset=["customer_id"])`. -->
<!-- hint: Kota: `.str.strip().str.title()` menghasilkan `"Jkt"` untuk jkt, jadi ganti `"Jkt"` sesudahnya. -->
<!-- hint: Telepon: `.replace({"-": None, "": None})`, lalu `.str.replace(r"^\+62", "0", regex=True)`. -->
<!-- /exercise -->

<!-- quiz -->
1. Kenapa memuat ekspor berantakan dengan `dtype=str`?
   - [x] Supaya pandas tidak menebak tipe dan merusak nilai, misalnya membuang nol di depan nomor telepon
   - [ ] Kolom teks lebih cepat
   - [ ] pandas tidak bisa membaca angka dari CSV
   > Muat sebagai teks, periksa, lalu ubah setiap kolom dengan sengaja.
2. Sepersepuluh nilai pesanan hilang. Pilihan mana yang paling buruk?
   - [ ] Laporkan analisis pada nilai yang diketahui dan sebutkan berapa yang hilang
   - [x] Isi dengan rata-rata supaya kolomnya lengkap
   - [ ] Cari tahu dulu kenapa nilainya hilang
   > Mengisi dengan rata-rata mengarang data dan membuat sebaran terlihat lebih kecil dari kenyataannya.
3. Apa yang dilakukan `pd.to_datetime(s, errors="coerce")` terhadap `"31/02/2025"`?
   - [ ] Memunculkan error
   - [x] Mengembalikan NaT, timestamp yang hilang
   - [ ] Mengembalikan 3 Maret
   > coerce mengubah nilai yang tidak bisa dikonversi menjadi nilai hilang, seperti TRY_CAST.
4. Kenapa langkah-langkah pembersihan dibungkus dalam fungsi?
   - [ ] pandas mewajibkannya
   - [x] Pembersihan yang sama bisa dijalankan pada ekspor berikutnya, dan fungsinya mendokumentasikan setiap keputusan
   - [ ] Fungsi membuat datanya lebih kecil
   > Pembersihan adalah pekerjaan berulang; kode yang bisa dijalankan ulang adalah catatan tentang apa yang dikerjakan.
<!-- /quiz -->
