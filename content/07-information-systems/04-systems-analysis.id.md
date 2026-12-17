---
title: Analisis dan perancangan sistem
summary: System development life cycle, pendekatan waterfall dan agile, mengumpulkan kebutuhan, kebutuhan fungsional dan non-fungsional, user story dengan acceptance criteria, serta beralih dari kebutuhan ke aliran data, rancangan entity-relationship, dan tabel yang berjalan.
---

## Siklus hidup sebuah sistem

Setiap sistem informasi melewati aktivitas yang sama, apa pun metodenya: **rencanakan** (kenapa dibangun, apakah layak), **analisis** (apa yang harus dilakukannya), **rancang** (bagaimana ia melakukannya), **bangun**, **uji**, **deploy**, lalu **rawat** selama bertahun-tahun. Itulah **system development life cycle** (SDLC). Metode-metode berbeda dalam cara mengurutkan dan mengulang aktivitas ini.

<!-- viz: sdlc -->

Kebanyakan organisasi sekarang bekerja secara iteratif (Scrum, Kanban) untuk produk yang terus berubah, dan menyisakan analisis dan perancangan di awal yang lebih banyak untuk sistem yang kesalahannya mahal: pembayaran, regulasi, integrasi dengan ERP. Bagaimanapun juga, pekerjaan analisnya sama: memahami kebutuhan dengan tepat, dan menuliskannya sehingga pembangun, penguji, dan pengguna sepakat.

## Kebutuhan

**Kebutuhan** (requirements) menjelaskan apa yang harus dilakukan sistem dan seberapa baik. Kebutuhan dikumpulkan dari wawancara, workshop, mengamati pekerjaan, dokumen dan data yang ada, serta prototipe yang bisa ditanggapi pengguna.

- **Kebutuhan fungsional** menyatakan apa yang dilakukan sistem: "pelanggan bisa memesan meja untuk sampai 10 orang di satu toko".
- **Kebutuhan non-fungsional** menyatakan seberapa baik: kinerja ("menu termuat dalam kurang dari dua detik"), keamanan, ketersediaan, kemudahan pakai, privasi, dan hukum yang harus dipatuhi.

Kebutuhan yang baik itu spesifik, bisa diuji, dan bisa ditelusuri ke tujuan bisnis. "Aplikasinya harus cepat" tidak bisa diuji; "95% pemuatan menu di bawah dua detik di 4G" bisa.

## User story

Tim agile menulis kebutuhan sebagai **user story**, singkat dan dari sudut pandang pengguna:

> Sebagai **pelanggan**, saya ingin **memesan meja untuk rombongan saya**, supaya **kami tidak perlu menunggu saat datang**.

Setiap story mendapat **acceptance criteria**, syarat yang menyatakan story itu selesai:

- Sebuah reservasi punya toko, tanggal dan jam, serta jumlah orang dari 1 sampai 10.
- Pelanggan bisa membatalkan sampai satu jam sebelumnya.
- Manajer toko melihat reservasi hari itu, diurutkan berdasarkan jam.

Acceptance criteria adalah titik temu analisis dan pengujian: masing-masing menjadi sebuah tes.

## Dari kebutuhan ke model

Dua model klasik menjembatani kebutuhan dan sistem yang berjalan:

- **Data flow diagram** (DFD) menunjukkan bagaimana data bergerak di antara pihak luar (pelanggan, toko), proses (membuat reservasi, membatalkan), dan penyimpanan data (reservasi), tanpa menyebut cara memprogramnya.
- **Entity-relationship diagram** (ERD) merancang datanya: entitas, atribut dan key-nya, serta relasi di antaranya, yang menjadi tabel, seperti di pelajaran normalisasi.

Untuk story reservasi, ERD-nya butuh satu entitas baru, **reservasi**, yang berelasi dengan satu toko dan satu pelanggan, dengan aturan dari acceptance criteria sebagai constraint:

~~~sql run
CREATE TABLE reservations (
  reservation_id INTEGER PRIMARY KEY,
  store_id       INTEGER NOT NULL REFERENCES stores (store_id),
  customer_id    INTEGER NOT NULL REFERENCES customers (customer_id),
  reserved_for   TIMESTAMP NOT NULL,
  party_size     INTEGER NOT NULL CHECK (party_size BETWEEN 1 AND 10),
  status         VARCHAR NOT NULL CHECK (status IN ('booked', 'cancelled', 'seated'))
);

INSERT INTO reservations VALUES
  (1, 1, 12, '2026-01-10 10:00', 4, 'booked'),
  (2, 1, 40, '2026-01-10 09:00', 2, 'cancelled'),
  (3, 3, 7,  '2026-01-10 15:30', 6, 'booked');

SELECT * FROM reservations ORDER BY reserved_for;
~~~

Coba rombongan 12 orang: constraint `CHECK` menegakkan acceptance criterion itu di database sendiri, aplikasi apa pun yang menulis ke sana.

<!-- exercise: reservations | Daftar reservasi untuk manajer -->
Buat tabel `reservations` dari pelajaran dan masukkan reservasi-reservasi ini:

| reservation_id | store_id | customer_id | reserved_for | party_size | status |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 12 | 2026-01-10 10:00 | 4 | booked |
| 2 | 1 | 40 | 2026-01-10 09:00 | 2 | cancelled |
| 3 | 3 | 7 | 2026-01-10 15:30 | 6 | booked |
| 4 | 1 | 55 | 2026-01-10 08:30 | 3 | booked |

Lalu terapkan acceptance criterion ketiga: untuk toko **Kemang** pada **10 Januari 2026**, kembalikan reservasi yang tidak dibatalkan, dengan `reserved_for`, `customer_name` (dari `customers`), dan `party_size`, diurutkan berdasarkan jam.

<!-- hint: Masukkan keempat baris dengan satu `INSERT INTO reservations VALUES (...), (...)`. -->
<!-- hint: Join `stores` untuk menyaring area dan `customers` untuk namanya; buang yang dibatalkan. -->
<!-- /exercise -->

<!-- quiz -->
1. Mana yang merupakan kebutuhan non-fungsional?
   - [ ] Pelanggan bisa membatalkan reservasi
   - [x] 95% pemuatan menu selesai dalam dua detik di 4G
   - [ ] Manajer melihat reservasi hari ini
   > Kebutuhan non-fungsional menggambarkan kualitas seperti kecepatan, keamanan, dan ketersediaan.
2. Apa yang membuat "aplikasinya harus mudah dipakai" menjadi kebutuhan yang lemah?
   - [x] Tidak bisa diuji sebagaimana tertulis
   - [ ] Ia non-fungsional
   - [ ] Terlalu pendek
   > Tulis ulang agar terukur, misalnya sebagai tingkat penyelesaian tugas dalam uji kegunaan.
3. Untuk apa acceptance criteria?
   - [ ] Memperkirakan biaya
   - [x] Menyatakan kapan sebuah user story selesai, sehingga masing-masing bisa menjadi tes
   - [ ] Memilih bahasa pemrograman
   > Acceptance criteria menghubungkan analisis dengan pengujian.
4. Bagaimana aturan "jumlah orang 1 sampai 10" bisa ditegakkan untuk setiap aplikasi yang menulis reservasi?
   - [ ] Dengan memeriksanya di antarmuka pengguna saja
   - [x] Dengan constraint CHECK pada tabel
   - [ ] Dengan laporan bulanan yang mendaftar pelanggaran
   > Constraint di database berlaku untuk setiap penulis, apa pun kodenya.
<!-- /quiz -->
