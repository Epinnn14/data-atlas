---
title: Tanggal, teks, dan membersihkan nilai berantakan
summary: Membongkar tanggal dan membulatkannya ke periode, aritmetika tanggal, fungsi teks untuk pembersihan, CAST dan TRY_CAST, COALESCE dan NULLIF, serta membersihkan ekspor berantakan langkah demi langkah.
---

## Membongkar timestamp

Waktu ada di hampir setiap pertanyaan bisnis: per hari, per minggu, per jam, per hari dalam seminggu. DuckDB punya fungsi untuk mengambil setiap bagian dari `DATE` atau `TIMESTAMP`:

~~~sql run
SELECT ordered_at,
       ordered_at::DATE         AS day,
       year(ordered_at)         AS year,
       month(ordered_at)        AS month,
       hour(ordered_at)         AS hour,
       isodow(ordered_at)       AS weekday_number,
       dayname(ordered_at)      AS weekday,
       strftime(ordered_at, '%d %b %Y') AS pretty
FROM orders
LIMIT 4;
~~~

`isodow` memberi nomor hari dari Senin (1) sampai Minggu (7), yang dipakai untuk mengurutkan ketika nama hari harus muncul sesuai urutan kalender, bukan urutan abjad. `::DATE` hanya menyimpan tanggalnya; `x::TIPE` adalah bentuk singkat DuckDB untuk `CAST(x AS TIPE)`.

## Membulatkan ke periode

Untuk "per minggu" atau "per bulan", bulatkan setiap timestamp ke bawah ke awal periodenya dengan `date_trunc`, lalu kelompokkan berdasarkan hasilnya:

<!-- viz: date-trunc -->

~~~sql run
SELECT date_trunc('week', ordered_at)::DATE AS week_start,
       COUNT(*) AS orders
FROM orders
WHERE ordered_at >= '2025-11-01' AND ordered_at < '2025-12-01'
GROUP BY week_start
ORDER BY week_start;
~~~

Tanggal yang dibulatkan lebih baik daripada angka tahun dan bulan yang terpisah: urutannya benar, hanya satu kolom, dan grafik membacanya sebagai waktu.

## Aritmetika tanggal

Tambah atau kurangi sebuah `INTERVAL`, ukur jarak dua tanggal dengan `date_diff`:

~~~sql run
SELECT c.name,
       c.signup_date,
       MIN(o.ordered_at)::DATE AS first_order,
       date_diff('day', c.signup_date, MIN(o.ordered_at)::DATE) AS days_to_first_order,
       c.signup_date + INTERVAL 30 DAY AS trial_ends
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.customer_id
GROUP BY c.name, c.signup_date
ORDER BY days_to_first_order DESC, c.name
LIMIT 5;
~~~

## Fungsi teks

Sebagian besar pembersihan dikerjakan dengan beberapa fungsi teks:

| Fungsi | Gunanya | Contoh hasil |
| --- | --- | --- |
| `trim(s)` | membuang spasi di kedua ujung | `' Jakarta '` → `'Jakarta'` |
| `lower(s)`, `upper(s)` | mengubah huruf besar kecil | `'SURABAYA'` → `'surabaya'` |
| `replace(s, a, b)` | mengganti setiap `a` dengan `b` | `'+62812'` → `'0812'` |
| `left(s, n)`, `substr(s, i, n)` | memotong sebagian | `left('Bandung', 3)` → `'Ban'` |
| `length(s)` | menghitung karakter | `7` |
| `split_part(s, sep, n)` | potongan ke-n di antara pemisah | `split_part('Ana Pratama', ' ', 1)` → `'Ana'` |
| `s1 \|\| s2` | menyambung teks | `'Kopi' \|\| ' Kita'` |
| `regexp_matches(s, p)` | menguji pola | `regexp_matches('0812', '^[0-9]+$')` |

## Tipe yang gagal, dan nilai yang hilang

`CAST('abc' AS INTEGER)` menghentikan seluruh query dengan error. Di data yang berantakan pakai `TRY_CAST`, yang memberi NULL untuk nilai yang tidak bisa diubah, sehingga kamu bisa menemukan dan menghitungnya. Untuk tanggal dengan format tertentu ada `strptime(teks, format)` dan kembarannya yang pemaaf, `TRY_STRPTIME`.

Dua fungsi menangani nilai yang hilang:

- `COALESCE(a, b, c)` mengembalikan argumen pertama yang tidak NULL: `COALESCE(channel, 'unknown')`.
- `NULLIF(a, b)` mengembalikan NULL jika `a = b`, selain itu `a`. Ia mengubah tanda pengganti menjadi nilai hilang yang sebenarnya, seperti `NULLIF(phone, '-')`, dan menghindari pembagian dengan nol: `x / NULLIF(y, 0)`.

## Membersihkan ekspor, langkah demi langkah

`raw_customers` adalah ekspor pelanggan seperti yang datang dari sistem lama: semua kolom berupa teks, kota ditulis dengan lima cara, tanggal datang dalam dua format, telepon memakai `-` untuk "tidak ada", dan beberapa baris muncul dua kali. Lihat dulu:

~~~sql run
SELECT city, COUNT(*) AS rows
FROM raw_customers
GROUP BY city
ORDER BY rows DESC, city;
~~~

Lalu bangun pembersihannya satu kolom demi satu kolom, di dalam CTE, dan periksa setiap langkah:

~~~sql run
WITH clean AS (
  SELECT DISTINCT
         TRY_CAST(customer_id AS INTEGER) AS customer_id,
         trim(name) AS name,
         CASE
           WHEN lower(trim(city)) = 'jkt' THEN 'Jakarta'
           ELSE upper(left(trim(city), 1)) || lower(substr(trim(city), 2))
         END AS city,
         COALESCE(TRY_STRPTIME(signup_date, '%Y-%m-%d'),
                  TRY_STRPTIME(signup_date, '%d/%m/%Y'))::DATE AS signup_date,
         CASE
           WHEN NULLIF(phone, '-') IS NULL THEN NULL
           WHEN phone LIKE '+62%' THEN '0' || substr(phone, 4)
           ELSE phone
         END AS phone
  FROM raw_customers
)
SELECT *
FROM clean
ORDER BY customer_id
LIMIT 10;
~~~

Setiap baris memuat sebuah keputusan: `jkt` berarti Jakarta, tanggal dengan garis miring adalah hari/bulan/tahun, `-` berarti tanpa telepon, `+62` menjadi `0` di depan. Keputusan seperti ini sebaiknya ditulis di tempat yang bisa ditemukan orang lain, karena mengubah angka. Di bagian data engineering, langkah seperti ini menjadi pipeline yang teruji, bukan query sekali pakai.

<!-- exercise: weekdays | Pesanan per hari dalam seminggu -->
Hitung pesanan **selesai** per hari dalam seminggu. Kembalikan `day_number` (1 untuk Senin sampai 7 untuk Minggu), `weekday` (nama harinya), dan `orders`, sesuai urutan kalender.

<!-- hint: Mengurutkan berdasarkan nama menaruh Friday lebih dulu. Tambahkan `isodow(ordered_at) AS day_number` lalu urutkan dengannya. -->
<!-- hint: Kedua kolom hari masuk ke `GROUP BY`, dan hanya pesanan selesai yang dihitung. -->
<!-- /exercise -->

<!-- exercise: clean-cities | Bersihkan nama kota -->
Di `raw_customers`, bersihkan kolom `city`: buang spasi di ujung, tulis dengan huruf pertama kapital dan sisanya kecil (`'SURABAYA'` → `'Surabaya'`), dan ubah `jkt` menjadi `Jakarta`. Lalu hitung **pelanggan yang berbeda** (berdasarkan `customer_id`) per kota yang sudah bersih. Kembalikan `city` dan `customers`, diurutkan berdasarkan `city`.

<!-- hint: Huruf pertama kapital: `upper(left(trim(city), 1)) || lower(substr(trim(city), 2))`. -->
<!-- hint: Dua baris adalah duplikat baris lain, jadi hitung `DISTINCT customer_id`, bukan baris. -->
<!-- /exercise -->

<!-- exercise: parse-dates | Selamatkan tanggal daftar -->
`raw_customers.signup_date` berisi tanggal seperti `2025-03-14`, seperti `14/03/2025`, atau kosong. Ubah kedua format menjadi tanggal, lalu kembalikan satu baris berisi:

- `rows`: jumlah baris,
- `with_date`: berapa yang punya tanggal setelah diubah,
- `earliest`: tanggal paling awal, sebagai `DATE`.

<!-- hint: Nilai minimum di starter salah karena tanggalnya masih teks, yang menaruh '03/04/2025' sebelum '2024-...'. -->
<!-- hint: `COALESCE(TRY_STRPTIME(signup_date, '%Y-%m-%d'), TRY_STRPTIME(signup_date, '%d/%m/%Y'))::DATE` mencoba satu format, lalu yang lain. -->
<!-- /exercise -->

<!-- quiz -->
1. Kenapa mengelompokkan dengan `date_trunc('month', ordered_at)` dan bukan `month(ordered_at)`?
   - [x] Tanggal yang dibulatkan menyimpan tahunnya, urut sesuai waktu, dan dibaca grafik sebagai waktu; month() mencampur bulan Januari dari tahun berbeda
   - [ ] month() tidak ada
   - [ ] date_trunc lebih cepat
   > month() mengembalikan 1 sampai 12, jadi data beberapa tahun akan tercampur.
2. Apa hasil `TRY_CAST('12a' AS INTEGER)`?
   - [ ] Error
   - [ ] 12
   - [x] NULL
   > TRY_CAST mengembalikan NULL alih-alih gagal, sehingga nilai buruk bisa ditemukan dan dihitung.
3. Apa fungsi `COALESCE(channel, 'unknown')`?
   - [x] Mengembalikan channel-nya, atau 'unknown' jika channel-nya NULL
   - [ ] Mengganti setiap channel dengan 'unknown'
   - [ ] Membuang baris yang NULL
   > COALESCE mengembalikan argumen pertamanya yang tidak NULL.
4. Kenapa `x / NULLIF(y, 0)` dipakai?
   - [ ] Untuk membulatkan hasil
   - [x] Jika y bernilai 0, NULLIF menjadikannya NULL, sehingga hasilnya NULL alih-alih error atau tak hingga
   - [ ] Untuk mengubah NULL menjadi 0
   > Membagi dengan NULL menghasilkan NULL, sebuah "tidak terdefinisi" yang jujur.
5. Aturan pembersihan mengubah 'jkt' menjadi 'Jakarta'. Kenapa aturan seperti itu perlu ditulis?
   - [ ] SQL mewajibkan komentar
   - [x] Itu keputusan yang mengubah angka, dan orang lain perlu mengetahui dan menyetujuinya
   - [ ] Supaya query berjalan lebih cepat
   > Pembersihan adalah penilaian, bukan sekadar kode. Aturan yang terdokumentasi bisa ditinjau dan dipakai ulang.
<!-- /quiz -->
