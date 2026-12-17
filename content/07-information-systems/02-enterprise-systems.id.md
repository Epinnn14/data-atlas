---
title: Sistem enterprise: ERP, CRM, dan SCM
summary: Kenapa organisasi berpindah dari aplikasi-aplikasi terpisah ke sistem enterprise yang terintegrasi, apa yang dilakukan sistem ERP, CRM, dan SCM, master data dan kenapa harus dipakai bersama, serta mengelompokkan pelanggan seperti yang dilakukan CRM.
---

## Dari pulau-pulau menjadi satu sistem

Bisnis yang tumbuh mengumpulkan aplikasi: kasir, paket akuntansi, spreadsheet stok, daftar email, portal aplikasi pesan-antar. Masing-masing menyimpan salinan produk, harga, dan pelanggannya sendiri, dan seseorang mengetik ulang data di antaranya. Salinan-salinan itu makin berbeda, tutup buku akhir bulan butuh seminggu, dan tidak ada yang bisa menjawab "seberapa untung produk ini?" karena biaya, stok, dan penjualan tinggal di tempat berbeda.

<!-- viz: integration -->

**Sistem enterprise** mengintegrasikan proses-proses ini di atas data bersama. Tiga keluarga yang akan kamu temui di mana-mana:

- **ERP** (enterprise resource planning): keuangan dan akuntansi, pembelian, persediaan, produksi, SDM dan penggajian, dalam satu database. SAP, Oracle, Microsoft Dynamics, Odoo, dan di Indonesia juga produk lokal seperti Accurate.
- **CRM** (customer relationship management): semua tentang pelanggan: kontak, pembelian, kampanye, loyalitas, tiket layanan. Salesforce, HubSpot, Zoho.
- **SCM** (supply chain management): pemasok, pembelian, logistik dan pengiriman, peramalan permintaan.

Batasnya tumpang tindih, dan banyak produk mencakup beberapa sekaligus. Yang sama adalah idenya: satu proses, satu set data, lintas departemen.

## Master data

Entitas yang dipakai bersama oleh setiap proses (pelanggan, produk, toko, pemasok, karyawan) adalah **master data**. Ketika kasir, aplikasi, dan CRM masing-masing menyimpan daftar pelanggannya sendiri, orang yang sama menjadi tiga pelanggan, dan setiap laporan menghitungnya berbeda. **Master data management** (MDM) memberi setiap entitas satu catatan yang dipercaya, satu pemilik, dan satu key yang dipakai di mana-mana. Ia kurang terlihat dibanding aplikasi baru, dan sering lebih bernilai.

## Membeli dan mengimplementasikan

Sistem enterprise jarang dibangun sendiri; biasanya dibeli lalu dikonfigurasi. Itu membawa keputusan-keputusannya sendiri:

- **Fit and gap**: proses mana yang didukung paket itu apa adanya, dan di mana organisasi harus mengubah prosesnya atau mengkustomisasi software-nya. Kustomisasi mahal dirawat; mengubah proses sulit bagi orang. Kebanyakan proyek melakukan keduanya.
- **Cloud atau on-premise**: software as a service lebih cepat dimulai dan diperbarui oleh vendor; on-premise memberi kendali lebih besar.
- **Total cost of ownership**: lisensi hanya sebagian kecil biaya, di samping implementasi, migrasi data, pelatihan, dan dukungan bertahun-tahun.

## Apa yang dilakukan CRM dengan datanya

CRM mengubah riwayat pesanan menjadi segmen yang bisa ditindaklanjuti tim pemasaran. Metode klasiknya adalah **RFM**: seberapa **baru** (recency) pelanggan membeli, seberapa **sering** (frequency), dan berapa **uang** (monetary) yang dibelanjakan.

~~~sql run
WITH rfm AS (
  SELECT o.customer_id,
         date_diff('day', MAX(o.ordered_at)::DATE, DATE '2025-12-31') AS recency_days,
         COUNT(DISTINCT o.order_id)     AS frequency,
         SUM(i.quantity * i.unit_price) AS monetary
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.order_id
  WHERE o.status = 'completed'
  GROUP BY o.customer_id
)
SELECT *
FROM rfm
ORDER BY monetary DESC
LIMIT 8;
~~~

Aturan pada tiga angka itu memilah pelanggan ke dalam kelompok dengan tindakan yang jelas: beri terima kasih kepada champion, menangkan kembali yang berisiko sebelum mereka pergi.

<!-- exercise: rfm-segments | Segmen RFM -->
Dengan recency (hari dari pesanan selesai terakhir sampai 2025-12-31), frequency (pesanan selesai), dan nilai monetary, masukkan setiap pelanggan yang punya pesanan selesai ke satu segmen, memeriksa aturan dengan urutan ini:

- `'champion'`: recency paling lama 30 hari **dan** minimal 6 pesanan,
- `'active'`: recency paling lama 30 hari,
- `'cooling'`: recency paling lama 90 hari,
- `'at risk'`: semua yang lain.

Kembalikan `segment`, `customers`, dan `avg_spend` (rata-rata nilai monetary, dibulatkan ke bilangan bulat), diurutkan berdasarkan `customers` dari terbanyak, lalu `segment`.

<!-- hint: Tambahkan segmennya dengan `CASE` di CTE kedua; urutan `WHEN` adalah urutan aturannya. -->
<!-- hint: Lalu kelompokkan berdasarkan segmen. -->
<!-- /exercise -->

<!-- quiz -->
1. Kasir, aplikasi, dan daftar email masing-masing menyimpan daftar pelanggannya sendiri. Apa akibat yang khas?
   - [x] Orang yang sama terhitung sebagai beberapa pelanggan, dan laporan-laporan tidak cocok
   - [ ] Laporan lebih cepat
   - [ ] Kualitas data lebih baik, karena ada cadangan
   > Master data bersama dengan satu key per pelanggan menyelesaikannya.
2. Keluarga sistem mana yang menangani pembelian, persediaan, dan akuntansi?
   - [x] ERP
   - [ ] CRM
   - [ ] BI
   > ERP mengintegrasikan proses-proses sumber daya dalam satu database.
3. Sebuah paket tidak mendukung cara perusahaan menyetujui pembelian. Apa dua pilihannya?
   - [ ] Beli paket kedua atau berhenti menyetujui pembelian
   - [x] Ubah prosesnya agar cocok dengan software, atau kustomisasi software-nya, masing-masing dengan biayanya
   - [ ] Tidak ada yang bisa dilakukan
   > Analisis fit-gap memutuskan, proses demi proses.
4. Apa kepanjangan RFM?
   - [ ] Revenue, forecast, margin
   - [x] Recency, frequency, monetary value
   - [ ] Region, format, market
   > Tiga angka sederhana per pelanggan yang memprediksi siapa yang akan membeli lagi.
<!-- /quiz -->
