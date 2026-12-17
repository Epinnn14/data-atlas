---
title: Pekerjaan data dan perjalanan data
summary: Apa yang dikerjakan data analyst, data engineer, analytics engineer, dan orang sistem informasi, bagaimana data berjalan dari aplikasi sampai menjadi keputusan, dan query pertamamu pada data contoh.
---

## Kenapa organisasi membayar pekerjaan data

Setiap bisnis sudah punya data: setiap penjualan di kasir, setiap ketukan di aplikasi, setiap faktur. Sendirian, data itu tidak menjawab apa pun. Seseorang harus mengumpulkannya, menjaganya tetap benar, dan mengubahnya menjadi jawaban seperti "toko mana yang sebaiknya buka lebih lama di hari Jumat?" atau "apakah kartu member baru membuat pelanggan kembali?". Rangkaian pekerjaan itulah yang dibahas di kursus ini.

Di kursus ini kamu bekerja untuk **Kopi Kita**, jaringan kedai kopi kecil di enam kota di Indonesia. Kasir, aplikasi, dan situs webnya menghasilkan tabel yang akan kamu query di setiap pelajaran.

## Perjalanan data

Di hampir setiap organisasi, data melewati tahap yang sama:

1. **Sumber**: sistem yang menjalankan bisnis (kasir, aplikasi pemesanan, software akuntansi) menulis baris setiap kali sesuatu terjadi.
2. **Ingest**: salinan baris-baris itu diambil dari sistem sumber, supaya analisis tidak pernah memperlambat kasir.
3. **Simpan**: salinannya masuk ke **data warehouse** atau **data lake**, database yang dibuat untuk membaca data dalam jumlah besar.
4. **Transformasi**: tabel mentah dibersihkan, digabungkan, dan dibentuk ulang menjadi tabel dengan arti yang jelas, misalnya "satu baris per pesanan yang selesai".
5. **Analisis**: orang mengajukan pertanyaan dengan SQL, spreadsheet, Python, dan grafik.
6. **Putuskan**: seseorang mengubah harga, jadwal, atau rencana karena jawabannya.

<!-- viz: data-lifecycle -->

## Peran-perannya

Nama jabatannya tumpang tindih, dan di perusahaan kecil semuanya dipegang satu orang. Tetapi inti setiap peran cukup jelas:

| Peran | Sehari-hari mengerjakan | Alat utama |
| --- | --- | --- |
| Data analyst | menjawab pertanyaan bisnis, laporan, dashboard, menjelaskan hasil | SQL, spreadsheet, Python atau R, alat BI |
| Analytics engineer | mengubah tabel mentah menjadi model yang bersih, teruji, dan terdokumentasi | SQL, dbt, Git |
| Data engineer | pipeline yang memindahkan data, warehouse, keandalan dan biaya | SQL, Python, orkestrasi, cloud |
| Data scientist | prediksi, peramalan, eksperimen | Python, statistik, machine learning |
| Analis sistem informasi | merancang sistem dan proses yang menghasilkan data | kebutuhan pengguna, model proses, database |

Ada dua hal yang sama di semua peran. Pertama **SQL**, bahasa untuk bertanya kepada tabel; inilah hal pertama yang diajarkan kursus ini. Kedua, memahami **bisnisnya**: query yang benar untuk pertanyaan yang salah tetap saja salah.

## Query pertamamu

SQL dibaca hampir seperti kalimat bahasa Inggris. Query di bawah meminta semua kolom (`*`) dari lima baris pertama tabel `orders`. Tekan **Jalankan**: query ini berjalan di DuckDB, database yang bekerja di dalam browsermu, pada salinan baru data Kopi Kita.

~~~sql run
SELECT *
FROM orders
LIMIT 5;
~~~

Setiap baris adalah satu pesanan: siapa yang memesan (`customer_id`), di toko mana, kapan, apakah selesai, dan bagaimana dibayar. Kamu bisa mengubah query lalu menjalankannya lagi; tidak ada yang bisa merusak data, karena setiap run mulai dari salinan yang bersih.

Coba ganti `FROM orders` dengan `FROM stores`, atau hapus baris `LIMIT` untuk melihat ke-600 pesanan.

<!-- exercise: first-query | Keenam toko -->
Tulis query yang menampilkan **semua kolom dari semua baris** tabel `stores`. Tekan **Periksa** untuk membandingkan hasilmu dengan hasil yang diharapkan.

<!-- hint: Contoh di atas melakukan hal yang sama untuk `orders`. Ganti nama tabelnya dan buang `LIMIT`. -->
<!-- /exercise -->

<!-- quiz -->
1. Kenapa salinan data dimasukkan ke warehouse alih-alih langsung meng-query database kasir?
   - [x] Supaya analisis tidak memperlambat atau membahayakan sistem yang menjalankan bisnis, dan data dari banyak sistem bisa berkumpul
   - [ ] Karena database kasir tidak bisa menyimpan tanggal
   - [ ] Karena SQL hanya bisa dipakai di warehouse
   > Sistem sumber dibuat untuk mencatat transaksi dengan cepat. Query analisis yang berat tempatnya di salinan yang dibuat untuk dibaca.
2. Peran mana yang paling bertanggung jawab memastikan penjualan kemarin sampai di warehouse tepat waktu?
   - [ ] Data analyst
   - [x] Data engineer
   - [ ] Analis sistem informasi
   > Memindahkan data dari sumber ke penyimpanan dengan andal adalah inti data engineering.
3. Apa yang sama dari semua peran data?
   - [ ] Semuanya melatih model machine learning
   - [x] SQL, dan memahami pertanyaan bisnis di balik datanya
   - [ ] Semuanya merancang software kasir
   > SQL adalah bahasa bersama; pertanyaan bisnis menentukan apakah sebuah jawaban berguna.
4. Apa fungsi `LIMIT 5` di `SELECT * FROM orders LIMIT 5`?
   - [ ] Mengambil lima pesanan terbaru
   - [x] Mengembalikan paling banyak lima baris
   - [ ] Mengembalikan lima kolom
   > LIMIT memotong hasil setelah sejumlah baris. Tanpa ORDER BY, lima baris mana yang kamu dapat tidak dijamin.
<!-- /quiz -->
