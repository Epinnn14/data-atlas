---
title: Warehouse, lake, dan streaming
summary: Sistem OLTP dan OLAP, apa yang membuat data warehouse cepat, data lake dan lakehouse, pemrosesan terdistribusi dengan Spark, serta data streaming dengan Kafka dan jendela waktu.
---

## Dua jenis database

Database di balik kasir dan database di balik dashboard mengerjakan pekerjaan berbeda:

| | OLTP (transaksi) | OLAP (analitik) |
| --- | --- | --- |
| Query khas | membaca atau menulis satu pesanan | menjumlah setahun pesanan per kota |
| Baris per query | sedikit | jutaan |
| Penyimpanan | per baris | per kolom |
| Rancangan | dinormalisasi | star schema, tabel lebar |
| Contoh | PostgreSQL, MySQL, SQL Server | BigQuery, Snowflake, Redshift, Databricks SQL, ClickHouse, DuckDB |

Menjalankan analitik di database OLTP memperlambat bisnis; menjalankan kasir di sistem OLAP akan lambat karena alasan sebaliknya. Jadi data disalin dari yang satu ke yang lain, dan itulah yang dilakukan pipeline di pelajaran-pelajaran sebelumnya.

## Apa yang membuat warehouse cepat

- **Penyimpanan kolom dan kompresi**, seperti Parquet: hanya kolom yang dibutuhkan yang dibaca.
- **Massively parallel processing**: datanya dibagi ke banyak mesin atau core, masing-masing menghitung jawaban sebagian, lalu jawaban-jawaban itu digabungkan.
- **Partisi dan clustering**: data diatur berdasarkan tanggal atau penyaring umum lain, sehingga seluruh blok bisa dilewati.
- **Penyimpanan dan komputasi terpisah** (di warehouse cloud): data tersimpan murah di object storage, dan kamu membayar komputer hanya selama query berjalan. Ini membuat **biaya sebuah query** sebanding dengan data yang dipindainya: memilih tiga kolom untuk satu bulan alih-alih `SELECT *` atas seluruh sejarah lebih cepat sekaligus lebih murah.

## Lake dan lakehouse

**Data lake** adalah penyimpanan murah (seperti Amazon S3 atau Google Cloud Storage) yang menyimpan file jenis apa pun: tabel Parquet, log JSON, gambar. Fleksibel dan murah, tetapi file biasa tidak punya yang diberikan database: transaksi, update, skema yang andal. **Lakehouse** menambahkan semua itu di atas file dengan format tabel terbuka (Delta Lake, Apache Iceberg, Apache Hudi), sehingga file yang sama bisa di-query seperti tabel warehouse oleh beberapa mesin.

## Spark: ketika satu mesin tidak cukup

**Apache Spark** membagi sebuah job ke klaster mesin. API DataFrame dan Spark SQL-nya mirip pandas dan SQL; bedanya ada di bawah: data dibagi menjadi partisi, dan operasi yang butuh data dari beberapa partisi (`GROUP BY`, join) melakukan **shuffle** baris lewat jaringan, dan itulah bagian yang mahal. Banyak perusahaan tidak pernah membutuhkannya: satu proses DuckDB atau pandas menangani puluhan gigabyte dengan nyaman. Pakai klaster ketika datanya, bukan kebiasaannya, yang memerlukan.

## Streaming

Pipeline batch berjalan sesuai jadwal dan melihat data terlambat beberapa menit atau jam. Sebagian kebutuhan perlu hitungan detik: pemeriksaan penipuan pembayaran, hitungan pesanan langsung di aplikasi, tingkat stok. **Streaming** memproses event begitu datang.

Tulang punggung yang biasa adalah log seperti **Apache Kafka**: producer menambahkan event ke sebuah **topic**, log menyimpannya berurutan selama berhari-hari, dan consumer sebanyak apa pun membacanya dengan kecepatan masing-masing. Mesin pemrosesan (Flink, Spark Structured Streaming, Kafka Streams) menghitung hasilnya terus-menerus.

Stream tidak punya akhir, jadi "hitung pesanannya" butuh jendela waktu:

<!-- viz: stream-windows -->

Dua masalah praktis langsung muncul. Event datang **terlambat atau tidak berurutan** (sebuah ponsel sedang offline), jadi sistem membedakan waktu event terjadi dari waktu event datang, dan membiarkan jendela terbuka sebentar untuk yang tertinggal. Dan hasilnya bisa diperbarui setelah pertama kali ditampilkan. Batch dengan jadwal pendek (setiap lima menit) sering sudah cukup, dan jauh lebih sederhana; streaming layak ketika hitungan detik penting.

Dalam SQL, tumbling window adalah timestamp yang dipotong, ide yang sama dengan `date_trunc`, dengan lebar apa pun:

~~~sql run
SELECT time_bucket(INTERVAL '15 minutes', event_time) AS window_start,
       COUNT(*) AS events,
       COUNT(*) FILTER (WHERE event_name = 'purchase') AS purchases
FROM events
WHERE event_time >= '2025-10-15' AND event_time < '2025-10-16'
GROUP BY window_start
ORDER BY window_start;
~~~

<!-- exercise: hourly-windows | Event aplikasi per jam -->
Untuk **15 Oktober 2025**, hitung event aplikasi dalam tumbling window **satu jam**. Kembalikan `window_start` dan `events`, yang paling lama lebih dulu; jam tanpa event tidak perlu punya baris.

<!-- hint: `time_bucket(INTERVAL '1 hour', event_time)` memberi awal jam setiap event. Kelompokkan berdasarkan itu. -->
<!-- /exercise -->

<!-- quiz -->
1. Kenapa analitik biasanya dijalankan pada salinan data di warehouse, bukan di database aplikasi?
   - [x] Query analitis yang panjang akan memperlambat sistem transaksi, dan keduanya dibuat untuk pekerjaan berbeda
   - [ ] Database aplikasi tidak bisa menjalankan SELECT
   - [ ] Warehouse menyimpan data lebih aman
   > OLTP dibuat untuk banyak baca-tulis kecil, OLAP untuk pemindaian besar.
2. Di warehouse cloud yang menagih berdasarkan data yang dipindai, query mana yang paling murah?
   - [ ] SELECT * atas seluruh sejarah
   - [x] Tiga kolom yang dibutuhkan, disaring ke satu bulan yang dipartisi
   - [ ] Query apa pun, harganya tetap
   > Penyimpanan kolumnar dan partisi berarti kamu hanya membayar yang kamu baca.
3. Apa yang ditambahkan format tabel lakehouse seperti Delta Lake atau Iceberg pada file di data lake?
   - [x] Transaksi, update, dan skema yang andal, sehingga file berperilaku seperti tabel
   - [ ] Jaringan yang lebih cepat
   - [ ] Dashboard otomatis
   > File-nya tetap terbuka dan murah, dengan jaminan database di atasnya.
4. Kenapa agregat streaming butuh jendela?
   - [ ] Stream selalu pendek
   - [x] Stream tidak pernah berakhir, jadi sebuah hitungan harus atas irisan waktu yang ditentukan
   - [ ] Jendela membuang event yang terlambat
   > Tumbling atau sliding window mengubah stream tanpa akhir menjadi grup-grup yang terbatas.
<!-- /quiz -->
