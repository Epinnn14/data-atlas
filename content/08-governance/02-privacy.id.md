---
title: Data pribadi dan hukum privasi
summary: Apa yang termasuk data pribadi, prinsip di balik Undang-Undang Pelindungan Data Pribadi (UU PDP) dan GDPR, hak subjek data dan pemberitahuan kebocoran, serta alat teknisnya: minimisasi, pseudonimisasi, agregasi, dan memeriksa bahwa kelompok cukup besar untuk dibagikan.
---

## Data pribadi

**Data pribadi** adalah informasi apa pun tentang orang yang teridentifikasi atau dapat diidentifikasi. Nama, nomor telepon, dan alamat email jelas termasuk; tetapi juga id pelanggan, riwayat lokasi yang tepat, atau kombinasi seperti "satu-satunya pelanggan di Medan yang mendaftar di Juni 2025", karena bisa dikaitkan kembali ke satu orang. Beberapa kategori bersifat **spesifik** (sensitif) dan butuh kehati-hatian ekstra: data kesehatan, biometrik dan genetik, catatan kejahatan, data anak, data keuangan.

Kopi Kita menyimpan data pribadi di `customers` (nama, kota), di `orders` (apa yang dibeli seseorang, di mana, dan kapan), dan di `events` (apa yang mereka lakukan di aplikasi). Setiap analis yang meng-query tabel-tabel itu sedang memproses data pribadi.

## Hukumnya

**Undang-Undang Pelindungan Data Pribadi** (UU PDP, UU No. 27 Tahun 2022) berlaku penuh sejak Oktober 2024. Undang-undang ini mengikuti model yang sama dengan **GDPR** Uni Eropa, dan prinsip-prinsipnya mirip:

- **Dasar hukum dan tujuan**: proses data pribadi hanya dengan dasar yang sah (persetujuan, kontrak, kewajiban hukum, di antaranya) dan untuk tujuan yang dinyatakan dan spesifik. Data yang dikumpulkan untuk poin loyalitas tidak otomatis boleh dipakai untuk keperluan lain.
- **Minimisasi**: kumpulkan dan simpan hanya yang dibutuhkan tujuannya.
- **Akurasi**, dan **retensi terbatas**: hapus atau anonimkan data ketika tujuannya sudah tercapai.
- **Keamanan**: lindungi dari kehilangan dan akses tanpa izin.
- **Akuntabilitas**: bisa menunjukkan bahwa kamu patuh.

Orang (**subjek data**) punya hak: mendapat informasi, mengakses datanya, memperbaikinya, menghapusnya, menarik persetujuan, dan menolak sebagian pemrosesan. Setelah terjadi **kebocoran**, UU PDP mewajibkan pemberitahuan tertulis kepada orang yang terdampak dan kepada lembaga berwenang dalam **3 × 24 jam**. Sanksinya mencakup denda administratif dan, untuk sebagian pelanggaran, sanksi pidana. (Pelajaran ini menjelaskan prinsip; bukan nasihat hukum untuk kasus tertentu.)

## Privacy by design

Bagi tim data, hukum ini menjadi kebiasaan yang dibangun ke dalam sistem:

- **Minimalkan dalam query dan tabel**: analisis pola pembelian jarang butuh nama atau nomor telepon. Jangan masukkan ke mart dan ekspor.
- **Batasi akses** ke kolom-kolom pengenal hanya untuk peran yang membutuhkannya (pelajaran berikutnya).
- **Pseudonimkan**: ganti pengenal langsung dengan kode, dan simpan kunci yang menghubungkan kode ke orangnya secara terpisah dan terlindungi. Data yang dipseudonimkan **tetap data pribadi** menurut kedua hukum, karena bisa dikaitkan kembali.
- **Anonimkan** hanya ketika identifikasi ulang tidak lagi mungkin secara wajar, biasanya dengan mengagregasi ke kelompok yang cukup besar.

<!-- viz: pseudonymise -->

## Apakah sebuah kelompok cukup besar?

Tabel hitungan pun bisa mengidentifikasi orang ketika sebuah kelompok sangat kecil: "1 pelanggan di Medan yang mendaftar di 2024" menunjuk ke satu orang, dan apa pun yang dilaporkan tentang kelompok itu (belanjanya, pesanannya) adalah tentang dia. Pengaman sederhananya adalah ukuran kelompok minimum, sering 5 atau 10, ide di balik **k-anonymity**: setiap kombinasi atribut pengenal di tabel yang dibagikan harus mencakup minimal *k* orang. Kelompok yang terlalu kecil digabung atau tidak disertakan.

~~~sql run
SELECT city, year(signup_date) AS signup_year, COUNT(*) AS customers
FROM customers
GROUP BY city, signup_year
ORDER BY customers, city;
~~~

<!-- exercise: small-groups | Temukan kelompok yang terlalu kecil untuk dibagikan -->
Seorang mitra menginginkan tabel pelanggan per `city` dan **bulan daftar** (`strftime(signup_date, '%Y-%m')`). Sebelum dibagikan, cari tahu seberapa berisiko itu. Kembalikan satu baris berisi:

- `groups`: jumlah kombinasi kota dan bulan,
- `small_groups`: berapa di antaranya yang berisi kurang dari 5 pelanggan,
- `customers_in_small_groups`: berapa pelanggan yang berada di kelompok-kelompok kecil itu.

<!-- hint: Taruh starter di sebuah CTE, lalu hitung atas barisnya dengan `FILTER (WHERE customers < 5)`. -->
<!-- /exercise -->

Hampir setiap kelompok berukuran kecil: tabel kota dan bulan akan membuka hampir setiap pelanggan. Kota dan tahun, atau wilayah dan kuartal, adalah tingkat yang lebih aman untuk dibagikan.

<!-- quiz -->
1. Apakah id pelanggan tanpa nama termasuk data pribadi?
   - [x] Ya, karena bisa dikaitkan ke orang yang dapat diidentifikasi
   - [ ] Tidak, tanpa nama ia anonim
   - [ ] Hanya jika berupa angka
   > Dapat diidentifikasi sudah cukup; kaitannya tidak harus di tabel yang sama.
2. Data loyalitas dikumpulkan untuk memberi poin. Tim pemasaran ingin memakainya untuk memprofilkan pelanggan bagi mitra. Prinsip mana yang dipertaruhkan?
   - [ ] Akurasi
   - [x] Pembatasan tujuan: tujuan baru butuh dasar hukumnya sendiri
   - [ ] Retensi
   > Data yang dikumpulkan untuk satu tujuan tidak bisa begitu saja dipakai untuk tujuan lain.
3. Seberapa cepat UU PDP mewajibkan pemberitahuan setelah kebocoran data pribadi?
   - [ ] Dalam 30 hari
   - [x] Dalam 3 × 24 jam, secara tertulis
   - [ ] Hanya jika pers mengetahuinya
   > Siapkan prosesnya sebelum kebocoran terjadi.
4. Nama diganti kode, dan kuncinya disimpan oleh TI. Data ini sekarang apa?
   - [ ] Anonim, jadi hukumnya tidak berlaku lagi
   - [x] Dipseudonimkan, dan tetap data pribadi
   - [ ] Terhapus
   > Pseudonimisasi mengurangi risiko, tetapi datanya masih bisa dikaitkan kembali.
<!-- /quiz -->
