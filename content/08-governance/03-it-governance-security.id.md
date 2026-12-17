---
title: Tata kelola TI dan keamanan informasi
summary: Tata kelola TI dan kerangka yang dipakai organisasi (COBIT, ITIL, ISO 27001), kerahasiaan, integritas, dan ketersediaan informasi, kontrol akses dengan peran dan least privilege, pemisahan tugas, backup, serta penanganan insiden.
---

## Tata kelola TI

**Tata kelola TI** memastikan belanja dan sistem TI melayani tujuan organisasi, dengan risiko yang terkendali. Ia menjawab pertanyaan seperti: proyek mana yang didanai, siapa yang menyetujui perubahan pada sistem kasir, bagaimana kita tahu ERP akan tersedia di hari gajian, apa yang terjadi jika seorang pemasok gagal?

Organisasi jarang menciptakannya sendiri. Mereka mengadaptasi kerangka:

- **COBIT** (dari ISACA): kerangka tujuan tata kelola dan manajemen untuk TI perusahaan, dipakai auditor dan direksi untuk memeriksa bahwa TI terkendali.
- **ITIL**: praktik untuk menjalankan layanan TI sehari-hari: manajemen insiden, manajemen masalah, manajemen perubahan, service desk.
- **ISO/IEC 27001**: standar internasional untuk sistem manajemen keamanan informasi; organisasi bisa disertifikasi terhadapnya.

Lulusan sistem informasi sering bekerja tepat di sini: sebagai auditor TI, analis tata kelola, atau manajer layanan.

## Keamanan informasi: tiga sifat

Keamanan melindungi tiga sifat informasi, **triad CIA**:

- **Kerahasiaan** (confidentiality): hanya orang berwenang yang bisa membacanya (nomor telepon pelanggan, gaji).
- **Integritas** (integrity): tidak diubah tanpa izin, dan perubahannya bisa ditelusuri (harga, pembayaran, tabel warehouse).
- **Ketersediaan** (availability): tersedia saat dibutuhkan (kasir di Sabtu pagi).

Setiap kontrol melayani satu atau lebih sifat itu, dan ketiganya saling tukar: perlindungan lebih bisa berarti ketersediaan lebih rendah.

## Kontrol akses

Orang mendapat akses lewat **peran**, bukan satu per satu: izin diberikan kepada peran ("analis"), dan orang diberi peran. Ketika seseorang berganti pekerjaan, kamu mengganti perannya alih-alih memburu puluhan izin. Inilah **role-based access control** (RBAC).

<!-- viz: rbac-matrix -->

Tiga prinsip membentuk peran-peran itu:

- **Least privilege**: setiap peran hanya mendapat yang dibutuhkan pekerjaannya, dan akses **ditolak secara bawaan**.
- **Pemisahan tugas** (segregation of duties): tidak ada satu orang yang menguasai seluruh proses yang sensitif. Orang yang membuat data pemasok tidak boleh juga menyetujui pembayaran kepadanya.
- **Tinjauan berkala**: akses diperiksa ulang secara berkala, dan dicabut ketika orang keluar. Akun mantan karyawan yang masih aktif adalah salah satu temuan paling umum dalam audit.

Database menerapkannya dengan `GRANT` dan `REVOKE` pada tabel, view, bahkan kolom; pola yang umum memberi analis sebuah view tanpa kolom pribadi alih-alih tabelnya sendiri.

## Ketika ada yang salah

- **Backup**, mengikuti aturan 3-2-1: tiga salinan, di dua jenis penyimpanan, satu di luar lokasi. Backup yang belum pernah dipulihkan dalam uji coba hanyalah harapan, bukan backup.
- **Penanganan insiden**: rencana untuk mendeteksi, membatasi, dan pulih dari insiden, termasuk siapa yang memutuskan dan siapa yang memberi tahu orang terdampak (dan lembaga berwenang, untuk data pribadi, dalam 3 × 24 jam menurut UU PDP).
- **Logging dan pemantauan**: catatan tentang siapa mengakses apa, disimpan aman dari perubahan, sehingga insiden bisa ditemukan dan diselidiki.

<!-- exercise: rbac-check | Akses berbasis peran, ditolak secara bawaan -->
Tulis `can(user, permission, user_roles, role_permissions)` yang mengembalikan `True` hanya jika salah satu peran pengguna memberikan izin itu. `user_roles` memetakan pengguna ke list peran; `role_permissions` memetakan peran ke list izin. Pengguna dan peran yang tidak dikenal tidak punya izin (ditolak secara bawaan).

~~~checks
izin sebuah peran diberikan
izin yang tidak diberikan peran mana pun ditolak
peran mana pun milik pengguna bisa memberikannya
pengguna tak dikenal dan peran tanpa izin ditolak
~~~

<!-- hint: Loop atas `user_roles.get(user, [])`, lalu cari setiap peran dengan `role_permissions.get(role, [])`. -->
<!-- hint: Kembalikan False di akhir: tolak kecuali ada yang secara eksplisit mengizinkan. -->
<!-- /exercise -->

<!-- quiz -->
1. Harga di kasir diubah tanpa izin. Sifat informasi mana yang dilanggar?
   - [ ] Kerahasiaan
   - [x] Integritas
   - [ ] Ketersediaan
   > Integritas berarti data tidak diubah tanpa izin.
2. Kenapa izin diberikan ke peran dan bukan ke orang per orang?
   - [x] Akses tetap konsisten dan mudah diubah saat orang masuk, pindah, atau keluar
   - [ ] Database tidak bisa memberi izin ke orang
   - [ ] Peran memberi akses lebih banyak
   > RBAC membuat akses bisa dikelola dan ditinjau.
3. Seorang karyawan bisa menambah pemasok baru sekaligus menyetujui pembayaran kepadanya. Prinsip mana yang hilang?
   - [ ] Least privilege
   - [x] Pemisahan tugas
   - [ ] Ketersediaan
   > Memisahkan langkah-langkah sensitif ke beberapa orang mencegah kecurangan oleh satu orang.
4. Kerangka mana yang membahas menjalankan layanan TI sehari-hari, seperti manajemen insiden dan perubahan?
   - [ ] COBIT
   - [x] ITIL
   - [ ] UU PDP
   > COBIT tentang tujuan tata kelola dan kendali; ISO 27001 tentang manajemen keamanan.
<!-- /quiz -->
