---
title: Proses bisnis dan process mining
summary: Apa itu proses bisnis, menggambarnya dengan swimlane dan simbol BPMN, menganalisis dan merancang ulang proses, serta process mining: membaca bagaimana sebuah proses sebenarnya berjalan dari data event yang ditinggalkan sistem.
---

## Pekerjaan sebagai rangkaian langkah

**Proses bisnis** adalah rangkaian aktivitas berulang yang mengubah sebuah input menjadi hasil untuk seseorang: pesanan menjadi minuman di tangan pelanggan, permintaan pembelian menjadi biji kopi yang sampai, lamaran kerja menjadi barista baru. Organisasi tersusun dari proses-proses, dan sistem informasi ada untuk mendukungnya. Analis SI yang tidak bisa menggambarkan prosesnya tidak bisa merancang sistemnya.

## Menggambar proses

Proses digambar supaya semua orang bisa sepakat tentang apa yang sebenarnya terjadi. Notasi standarnya adalah **BPMN** (Business Process Model and Notation), yang intinya kecil:

- **Event** (lingkaran): yang memulai atau mengakhiri proses, seperti "pelanggan datang".
- **Aktivitas** (persegi panjang bersudut bulat): pekerjaannya, seperti "membuat minuman".
- **Gateway** (belah ketupat): keputusan dan percabangan, seperti "bayar lewat aplikasi?".
- **Alur** (panah) yang menghubungkannya, dan **swimlane** yang menunjukkan siapa mengerjakan setiap aktivitas: sebuah peran, departemen, atau sistem.

<!-- viz: process-flow -->

Mulai dari proses **as-is**, cara proses benar-benar berjalan hari ini, dari wawancara dan pengamatan, bukan dari manual resmi. Lalu analisis: di mana sesuatu menunggu, di mana data diketik dua kali, di mana ada serah terima antara orang dan sistem, langkah mana yang tidak menambah apa pun bagi pelanggan? Proses **to-be** menghilangkannya. Rancangan ulang pemesanan di atas memotong input ganda dan serah terima kertas, dan memberi tim aplikasi data untuk setiap langkah.

## Mengukur proses

Proses diukur dari beberapa dimensi:

- **Waktu**: cycle time dari awal sampai akhir, dan waktu tunggu di antara langkah.
- **Biaya**: tenaga dan sumber daya per kasus.
- **Kualitas**: kesalahan, pengerjaan ulang, pembatalan.
- **Fleksibilitas**: seberapa baik proses menghadapi kasus yang tidak biasa.

Perbaikan menukar dimensi-dimensi ini satu sama lain: proses yang lebih cepat bisa lebih mahal, yang lebih murah bisa lebih banyak salah.

## Process mining

Setiap sistem yang mendukung sebuah proses meninggalkan **event log**: kasus mana (sebuah pesanan, sesi pelanggan), aktivitas apa, dan kapan. **Process mining** merekonstruksi proses sebenarnya dari log itu: jalur mana yang benar-benar diambil kasus, berapa lama setiap langkah, di mana kasus berulang atau berhenti. Ia sering menemukan bahwa proses sebenarnya berbeda dari yang digambar.

Tabel `events` Kopi Kita adalah log seperti itu, dengan pelanggan sebagai kasusnya. `LEAD` memasangkan setiap event dengan event berikutnya dari pelanggan yang sama, yang memberi perpindahan antar langkah:

~~~sql run
WITH steps AS (
  SELECT customer_id,
         event_name,
         event_time,
         LEAD(event_name) OVER w AS next_event,
         LEAD(event_time) OVER w AS next_time
  FROM events
  WINDOW w AS (PARTITION BY customer_id ORDER BY event_time, event_id)
)
SELECT event_name, next_event, COUNT(*) AS times
FROM steps
WHERE next_event IS NOT NULL
GROUP BY event_name, next_event
ORDER BY times DESC
LIMIT 8;
~~~

Sebagian perpindahan berjalan "mundur" (pembelian diikuti membuka aplikasi): itu kunjungan baru, bukan bagian dari kasus yang sama. Alat process mining sungguhan mendefinisikan kasusnya lebih hati-hati, di sini dengan memecah event seorang pelanggan menjadi sesi-sesi ketika jaraknya jauh.

<!-- exercise: step-times | Waktu antar langkah -->
Pasangkan setiap event dengan event berikutnya dari pelanggan yang sama (diurutkan berdasarkan `event_time`, lalu `event_id`). Simpan hanya pasangan yang event berikutnya adalah langkah **berbeda** dan datang **kurang dari 30 menit** kemudian, supaya setiap pasangan termasuk satu kunjungan. Kembalikan `step` (ditulis sebagai `event_name || ' -> ' || next_event`), `times`, dan `avg_seconds`, rata-rata waktu di antara kedua event dalam detik, dibulatkan ke bilangan bulat. Urutkan berdasarkan `times`, terbanyak lebih dulu.

<!-- hint: Mulai dari contohnya: `LEAD` memberi event berikutnya dan waktunya. -->
<!-- hint: Saring dengan `next_event <> event_name` dan `date_diff('minute', event_time, next_time) < 30`, lalu kelompokkan berdasarkan teks langkahnya. -->
<!-- /exercise -->

Setiap langkah butuh sekitar dua menit, jadi waktu bukanlah tempat pelanggan hilang. Funnel dari Level 1 menunjukkan penurunannya terjadi di antara melihat menu dan menambah ke keranjang: pelanggan memutuskan tidak membeli, bukan menyerah karena menunggu. Itu mengarah ke menu dan harga, bukan kecepatan aplikasi.

<!-- quiz -->
1. Apa yang ditunjukkan swimlane di diagram proses?
   - [x] Siapa (peran, departemen, atau sistem mana) yang mengerjakan setiap aktivitas
   - [ ] Berapa lama setiap langkah
   - [ ] Biaya prosesnya
   > Lane membuat serah terima antara orang dan sistem terlihat.
2. Kenapa memodelkan proses as-is sebelum merancang to-be?
   - [ ] Diwajibkan BPMN
   - [x] Perbaikan harus mulai dari cara pekerjaan benar-benar terjadi, termasuk jalan pintasnya
   - [ ] Proses to-be selalu sama dengan as-is
   > Merancang dari prosedur resmi melewatkan masalah yang sebenarnya.
3. Apa yang dibutuhkan process mining?
   - [ ] Wawancara dengan setiap karyawan
   - [x] Event log dengan id kasus, aktivitas, dan timestamp
   - [ ] Diagram BPMN
   > Sistem meninggalkan log ini sebagai hasil sampingan pekerjaan.
4. Rata-rata waktu antar langkah sekitar dua menit, tetapi separuh pengunjung tidak pernah menambah ke keranjang. Apa artinya?
   - [x] Orang memutuskan tidak membeli, bukan menyerah karena aplikasinya lambat
   - [ ] Aplikasinya terlalu lambat
   - [ ] Datanya salah
   > Gabungkan waktu dan konversi untuk menemukan hambatan yang sebenarnya.
<!-- /quiz -->
