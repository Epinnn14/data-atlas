---
title: Apa itu sistem informasi
summary: Lima komponen sistem informasi, perbedaan data dan informasi, jenis-jenis sistem dari pemrosesan transaksi sampai dashboard eksekutif, dan bagaimana sistem informasi menciptakan nilai bagi organisasi.
---

## Lebih dari sekadar software

**Sistem informasi** (SI) adalah gabungan yang mengubah data menjadi informasi yang ditindaklanjuti organisasi. Software hanya satu bagiannya. Daftar yang biasa terdiri dari lima komponen:

1. **Orang**: barista, manajer, analis, pelanggan yang memakai aplikasi.
2. **Proses**: langkah-langkah yang disepakati, seperti cara pesanan diterima, dibayar, dan disiapkan.
3. **Data**: fakta yang dicatat, di tabel seperti yang sudah kamu query.
4. **Software**: aplikasi kasir, aplikasi pemesanan, warehouse, dashboard.
5. **Hardware dan jaringan**: mesin kasir, ponsel, server, cloud.

Sebuah sistem gagal ketika salah satunya hilang. Aplikasi sempurna dengan proses yang tidak diikuti siapa pun menghasilkan data yang salah; data yang baik yang tidak pernah sampai ke manajer yang memutuskan tidak ada gunanya. Sistem informasi sebagai bidang ilmu mempelajari kelimanya bersama-sama, dan itulah yang membedakannya dari ilmu komputer (kebanyakan software) dan data science (kebanyakan data).

## Data, informasi, pengetahuan

**Data** adalah fakta yang dicatat: pesanan 1042, 2 Cold Brew, 70 000 rupiah, 08.14. **Informasi** adalah data yang disusun untuk menjawab pertanyaan: Tunjungan menjual 811 000 rupiah di bulan Desember, terbanyak dari semua toko. **Pengetahuan** adalah pemahaman yang dibangun dari informasi: penjualan Desember turun ketika kasir Medan offline, jadi seseorang perlu memeriksanya setiap minggu. Setiap langkah butuh konteks dan tujuan yang tidak ada di data mentah.

## Jenis-jenis sistem

Organisasi punya sistem di setiap tingkat, masing-masing melayani orang yang berbeda:

<!-- viz: is-pyramid -->

- **Sistem pemrosesan transaksi (TPS)** mencatat operasi harian: setiap penjualan, pembayaran, dan pengiriman. Harus cepat, andal, dan benar, dan menjadi sumber hampir semua data di kursus ini.
- **Sistem informasi manajemen (MIS)** meringkas transaksi menjadi laporan rutin untuk manajer: penjualan per toko per bulan dibanding target.
- **Sistem pendukung keputusan (DSS)** membantu keputusan yang kurang rutin lewat model dan analisis what-if: efek perubahan harga, lokasi terbaik untuk toko baru.
- **Sistem informasi eksekutif (EIS)** memberi pimpinan puncak beberapa angka kunci dan tren, sering dengan data dari luar.

Alat-alat modern mengaburkan batasnya (satu alat BI melayani beberapa tingkat), tetapi pembedaan ini tetap berguna untuk bertanya: untuk siapa ini, dan keputusan apa yang didukungnya?

## Bagaimana sistem informasi menciptakan nilai

Sistem informasi dibenarkan oleh apa yang bisa dilakukan organisasi dengan lebih baik berkat sistem itu: biaya lebih rendah (tidak ada input ganda di kasir), keputusan lebih baik (stok dipesan dari peramalan alih-alih tebakan), produk baru (pemesanan lewat aplikasi), hubungan lebih dekat dengan pelanggan (program loyalitas). Sistem informasi juga perubahan **sosio-teknis**: sistem baru mengubah pekerjaan dan kebiasaan, jadi banyak proyek SI gagal bukan karena teknologinya tetapi karena tidak diadopsi, dan karena itulah analis SI menghabiskan waktu sebanyak dengan orang dan proses seperti dengan software.

## Laporan MIS

Query di bawah adalah laporan MIS yang khas: data transaksi dari TPS, dibandingkan dengan target yang ditetapkan manajemen.

~~~sql run
CREATE TABLE targets (store_id INTEGER PRIMARY KEY, december_target INTEGER NOT NULL);
INSERT INTO targets VALUES (1, 800000), (2, 800000), (3, 700000), (4, 700000), (5, 400000), (6, 400000);

SELECT s.area, t.december_target, COUNT(o.order_id) AS december_orders
FROM targets AS t
JOIN stores AS s ON s.store_id = t.store_id
LEFT JOIN orders AS o ON o.store_id = t.store_id
                     AND o.status = 'completed'
                     AND o.ordered_at >= '2025-12-01'
GROUP BY s.area, t.december_target
ORDER BY december_orders DESC, s.area;
~~~

<!-- exercise: target-report | Pencapaian target Desember -->
Dengan tabel `targets` yang sama, kembalikan untuk setiap toko: `area`, `target` (target Desember), `revenue` (pendapatan Desember dari pesanan selesai, 0 jika tidak ada), dan `attainment_pct`, pendapatan sebagai persentase target, dibulatkan ke satu desimal. Urutkan berdasarkan `attainment_pct`, yang tertinggi lebih dulu.

<!-- hint: Hitung pendapatan Desember per toko di sebuah CTE, lalu `LEFT JOIN` ke targets supaya toko tanpa penjualan tetap ada. -->
<!-- hint: `COALESCE(d.revenue, 0)` mengubah pendapatan yang hilang menjadi 0. -->
<!-- /exercise -->

<!-- quiz -->
1. Aplikasi kasir baru berjalan sempurna, tetapi staf tetap menulis pesanan di kertas saat jam sibuk. Komponen sistem informasi mana yang gagal?
   - [ ] Software
   - [x] Proses (dan orang yang menjalankannya)
   - [ ] Hardware
   > Sistem informasi adalah orang, proses, data, software, dan hardware bersama-sama.
2. Mana yang merupakan informasi, bukan data?
   - [ ] Pesanan 1042 berisi 2 Cold Brew
   - [x] Tunjungan punya pendapatan Desember tertinggi dari semua toko
   - [ ] Timestamp kasir 08:14:31
   > Informasi adalah data yang disusun untuk menjawab pertanyaan.
3. Laporan bulanan penjualan per toko dibanding target termasuk jenis sistem apa?
   - [ ] Pemrosesan transaksi
   - [x] Sistem informasi manajemen
   - [ ] Sistem informasi eksekutif
   > MIS meringkas transaksi menjadi laporan rutin untuk manajer.
4. Kenapa banyak proyek sistem informasi gagal?
   - [ ] Teknologinya selalu terlalu baru
   - [x] Orang tidak mengadopsi sistem atau proses baru, walaupun software-nya berjalan
   - [ ] Database tidak bisa menangani data bisnis
   > Sistem informasi bersifat sosio-teknis: manajemen perubahan sama pentingnya dengan kode.
<!-- /quiz -->
