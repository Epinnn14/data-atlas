---
title: Proyek mini: ekspor data yang aman bagi privasi
summary: Level 4 dirangkai menjadi satu. Sebuah bank mitra menginginkan data pelanggan untuk promosi bersama. Putuskan apa yang boleh keluar, bangun ekspor teragregasi yang menyembunyikan kelompok kecil, ukur apa yang disembunyikan, dan beri analis internal tabel yang dipseudonimkan alih-alih nama.
---

## Tugasnya

Sebuah bank ingin menjalankan promosi bersama Kopi Kita dan meminta "daftar pelanggan beserta belanjanya". Pemilik bertanya kepadamu apa yang boleh dibagikan. Jawaban tata kelolanya jelas dari Level 4:

- Nama, nomor telepon, dan id pelanggan adalah data pribadi. Membagikannya ke perusahaan lain butuh dasar hukum dan tujuan yang tidak dicakup pengumpulan awalnya; untuk merencanakan promosi, bank tidak membutuhkannya.
- Agregat per kota dan tahun daftar sudah cukup untuk perencanaan, selama tidak ada kelompok yang begitu kecil sampai menunjuk ke individu.
- Di dalam Kopi Kita, analis yang mengerjakan promosi boleh memakai data yang dipseudonimkan, yang dilindungi seperti data pribadi lainnya.

Setiap langkah adalah satu query.

<!-- exercise: export | Langkah 1: ekspor teragregasi -->
Bangun ekspornya: per `city` pelanggan dan `signup_year` (tahun dari `signup_date`), jumlah `customers`, `orders` yang selesai, dan `revenue` dari pesanan itu. Pelanggan tanpa pesanan selesai tetap dihitung, dengan 0 pesanan dan 0 pendapatan. Buang setiap kelompok dengan **kurang dari 5 pelanggan**. Urutkan berdasarkan `city`, lalu `signup_year`.

<!-- hint: Pertama satu baris per pelanggan dengan pesanan dan pendapatannya (LEFT JOIN menyimpan pelanggan tanpa pesanan; syarat status ditaruh di ON). -->
<!-- hint: Lalu kelompokkan berdasarkan kota dan tahun, dan buang kelompok kecil dengan `HAVING COUNT(*) >= 5`. -->
<!-- /exercise -->

<!-- exercise: suppressed | Langkah 2: apa yang disembunyikan -->
Pemilik harus tahu apa yang disembunyikan ekspor itu. Kembalikan satu baris berisi `suppressed_groups` (kelompok kota dan tahun daftar dengan kurang dari 5 pelanggan) dan `suppressed_customers` (berapa pelanggan di dalamnya).

<!-- hint: Taruh starter di sebuah CTE dan simpan kelompok di bawah 5. -->
<!-- /exercise -->

Dua kelompok dengan total empat pelanggan ditahan: pelanggan di Yogyakarta dan Medan yang mendaftar di 2024 (toko Medan baru dibuka Juni 2025).

<!-- exercise: pseudonymised | Langkah 3: tabel yang dipseudonimkan untuk analis -->
Beri analis internal satu baris per pelanggan **tanpa nama**: `customer_code` (12 karakter pertama dari `sha256('kopi-2025-' || customer_id)`), `city`, `signup_month` (`strftime(signup_date, '%Y-%m')`), dan `completed_orders`. Urutkan berdasarkan `customer_code`.

<!-- hint: Ganti `customer_id` dan `name` dengan kodenya; pertahankan LEFT JOIN supaya pelanggan tanpa pesanan tetap ada. -->
<!-- /exercise -->

Teks `'kopi-2025-'` adalah **salt**: tanpanya, siapa pun bisa menghitung hash setiap id yang mungkin lalu membalik kodenya. Di sistem sungguhan, salt adalah rahasia yang disimpan terpisah dari datanya, dan tabelnya tetap diperlakukan sebagai data pribadi.

<!-- quiz -->
1. Kenapa ekspornya diagregasi alih-alih daftar pelanggan tanpa nama?
   - [x] Tujuan bank, merencanakan promosi, tidak butuh baris individu, dan agregat jauh lebih kecil risikonya
   - [ ] Daftar pelanggan terlalu besar untuk dikirim
   - [ ] Agregat selalu anonim
   > Minimisasi: bagikan sesedikit mungkin yang memenuhi tujuannya.
2. Kenapa pseudonimnya memakai salt?
   - [ ] Supaya kodenya lebih pendek
   - [x] Tanpa salt yang rahasia, hash setiap id bisa dihitung dan kodenya dibalik
   - [ ] Fungsi hash mewajibkannya
   > Pseudonim hanya sekuat rahasia di belakangnya.
<!-- /quiz -->
