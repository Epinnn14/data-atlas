---
title: Tata kelola data, metadata, dan lineage
summary: Siapa yang memutuskan tentang data dan siapa yang merawatnya, kebijakan dan standar, metadata dan katalog data, lineage dari sumber sampai laporan, serta membaca metadata database sendiri dengan SQL.
---

## Data butuh pemilik

Saat data sebuah organisasi tumbuh, muncul pertanyaan yang tidak bisa dijawab satu tim saja: siapa yang boleh melihat nomor telepon pelanggan? Definisi pendapatan mana yang resmi? Siapa yang memperbaiki daftar toko ketika dua sistem tidak cocok? Siapa yang memutuskan menghapus data dari 2019? **Tata kelola data** (data governance) adalah kumpulan peran, aturan, dan proses yang menjawabnya, supaya data bisa dipercaya, aman, dan dipakai dengan baik.

Peran-peran yang biasa:

- **Data owner**, pimpinan bisnis yang bertanggung jawab atas sebuah domain (data pelanggan, data keuangan), yang memutuskan siapa mendapat akses dan untuk apa data itu harus layak.
- **Data steward**, yang merawat data sehari-hari: definisi, masalah kualitas, entri katalog.
- **Data custodian**, biasanya TI dan data engineering, yang menyimpan, mengamankan, dan memindahkan data sesuai aturan.
- Sering juga **dewan tata kelola data** yang menetapkan kebijakan lintas domain.

## Kebijakan dan standar

Tata kelola dituliskan sebagai **kebijakan** (apa yang harus benar: data pelanggan diklasifikasikan rahasia) dan **standar** (bagaimana caranya: nama tabel, format tanggal, definisi resmi pelanggan aktif, berapa lama setiap jenis data disimpan). Kerangka seperti DAMA-DMBOK menjelaskan area yang harus dicakup sebuah program: kualitas data, metadata, keamanan, master data, arsitektur, dan lainnya.

Tata kelola yang baik ringan di mana bisa dan ketat di mana harus. Birokrasi yang membuat setiap permintaan butuh sebulan hanya mendorong orang menyalin data ke spreadsheet, yang justru kebalikan dari kendali.

## Metadata dan katalog

**Metadata** adalah data tentang data. Tiga jenis yang penting:

- **Teknis**: tabel, kolom, tipe, key, ukuran, kapan terakhir dimuat.
- **Bisnis**: arti sebuah tabel, definisi setiap ukuran, siapa pemiliknya, seberapa sensitif.
- **Operasional**: lineage, hasil tes kualitas, siapa yang memakainya.

**Katalog data** (DataHub, OpenMetadata, Atlan, Collibra, atau milik penyedia cloud) mengumpulkan semua ini di satu tempat yang bisa dicari, sehingga analis bisa menemukan tabel yang tepat dan memercayainya tanpa bertanya ke sana-sini. Database menyimpan metadata teknisnya sendiri, yang bisa dibaca dengan SQL lewat `information_schema`:

~~~sql run
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_catalog = current_database()
  AND table_name = 'orders'
ORDER BY ordinal_position;
~~~

## Lineage

**Lineage** mencatat dari mana setiap dataset berasal dan apa yang dibangun darinya, sampai ke kolom individual di alat yang baik. Ia menjawab dua pertanyaan sehari-hari: "dashboard ini salah, dari mana kesalahannya mungkin berasal?" (lihat ke hulu) dan "bolehkah saya mengubah kolom ini?" (lihat ke hilir, ke semua yang akan rusak).

<!-- viz: lineage -->

Alat-alat membangun lineage secara otomatis dengan membaca kode SQL dan pipeline, satu alasan lagi untuk menyimpan transformasi dalam kode (dbt, pipeline yang diorkestrasi) alih-alih di spreadsheet yang diedit tangan.

<!-- exercise: table-inventory | Inventaris tabel dari metadata -->
Dari `information_schema.columns`, kembalikan satu baris per tabel database saat ini dengan `table_name`, `columns` (berapa kolom yang dimilikinya), dan `text_columns` (berapa di antaranya bertipe `VARCHAR`), diurutkan berdasarkan `table_name`.

<!-- hint: Kelompokkan berdasarkan `table_name`; `COUNT(*) FILTER (WHERE data_type = 'VARCHAR')` menghitung kolom teks. -->
<!-- /exercise -->

<!-- quiz -->
1. Siapa yang bertanggung jawab memutuskan siapa yang boleh mengakses data pelanggan?
   - [x] Data owner untuk domain pelanggan
   - [ ] Siapa pun yang membangun database
   - [ ] Setiap analis untuk pekerjaannya sendiri
   > Owner adalah pimpinan bisnis yang bertanggung jawab atas sebuah domain data; custodian menjalankan keputusannya.
2. Mana yang merupakan metadata bisnis?
   - [ ] Tipe kolom ordered_at
   - [x] Definisi resmi pelanggan aktif, dan siapa pemiliknya
   - [ ] Ukuran tabel orders
   > Metadata bisnis menjelaskan arti dan tanggung jawab.
3. Sebuah kolom akan diganti namanya. Apa yang memberi tahu apa saja yang akan rusak?
   - [ ] Tipe data kolom itu
   - [x] Lineage ke hilir dari kolom itu
   - [ ] Jumlah barisnya
   > Lineage menunjukkan setiap model, laporan, dan dashboard yang dibangun di atasnya.
4. Kenapa tata kelola yang terlalu berat bisa mengurangi kendali atas data?
   - [ ] Ia menghapus data
   - [x] Persetujuan yang lambat mendorong orang menyalin data ke spreadsheet yang tidak dikelola
   - [ ] Kebijakan tidak boleh mencakup kualitas data
   > Tata kelola berhasil ketika mengikutinya lebih mudah daripada mengakalinya.
<!-- /quiz -->
