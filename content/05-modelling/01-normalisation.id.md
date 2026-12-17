---
title: Merancang tabel untuk aplikasi
summary: Entitas, relasi, dan key, anomali yang mengintai tabel datar, bentuk normal pertama, kedua, dan ketiga dengan kata-kata sederhana, dan cara mengubah permintaan fitur menjadi sekumpulan tabel.
---

## Dari permintaan menjadi tabel

Kopi Kita menginginkan program loyalitas: anggota mengumpulkan poin, dan anggota di tingkat yang lebih tinggi mendapat diskon. Sebelum menulis kode apa pun, seseorang harus memutuskan tabel apa yang menyimpannya. Rancangan itu, **model data**, menentukan pertanyaan apa yang bisa dijawab nanti dan kesalahan mana yang akan dicegah database. Ini pekerjaan bersama analis sistem informasi, developer software, dan data engineer.

Mulai dari **entitas**, hal-hal yang dibicarakan bisnis: pelanggan, tingkat (tier), event poin. Lalu **relasinya**: seorang pelanggan punya paling banyak satu keanggotaan, sebuah keanggotaan berada di satu tingkat, seorang anggota mendapat banyak event poin. Relasi satu-ke-banyak menjadi foreign key di sisi "banyak"; relasi banyak-ke-banyak butuh tabelnya sendiri di tengah, seperti `order_items` di antara pesanan dan produk.

## Kenapa bukan satu tabel besar?

Satu tabel datar dengan semuanya di setiap baris terlihat lebih sederhana. Ia mengundang tiga **anomali**:

<!-- viz: normal-forms -->

- **Anomali update**: fakta yang tersimpan di banyak baris (harga sebuah produk) harus diubah di semuanya; lewatkan satu dan datanya bertentangan sendiri.
- **Anomali insert**: kamu tidak bisa mencatat produk baru sampai ada yang memesannya, karena tidak ada baris untuk menaruhnya.
- **Anomali delete**: menghapus pesanan terakhir sebuah toko menghapus satu-satunya catatan di mana toko itu berada.

## Bentuk normal dengan kata-kata sederhana

**Normalisasi** menghilangkan anomali ini dengan menyimpan setiap fakta sekali. Tiga bentuk normal pertama mencakup hampir semua kasus praktis:

1. **Bentuk normal pertama (1NF)**: setiap sel berisi satu nilai. Tidak ada list di dalam sel (`"Cold Brew, Croissant"`), tidak ada kolom berulang (`product1`, `product2`, `product3`). Satu baris per item.
2. **Bentuk normal kedua (2NF)**: di tabel yang key-nya terdiri dari beberapa kolom, setiap kolom lain bergantung pada **seluruh** key. Di `order_items` (key: pesanan dan produk), `quantity` bergantung pada keduanya; `name` produk hanya bergantung pada produknya, jadi tempatnya di `products`.
3. **Bentuk normal ketiga (3NF)**: tidak ada kolom yang bergantung pada kolom non-key lain. Jika `stores` menyimpan `city` dan `city_population`, populasi bergantung pada kota, bukan pada toko: tempatnya di tabel `cities`.

Cara singkat mengingatnya: setiap kolom menggambarkan key, seluruh key, dan tidak lain selain key.

## Constraint adalah bagian dari rancangan

Sebuah rancangan selesai ketika database bisa menegakkannya: primary key, foreign key, `NOT NULL`, `UNIQUE`, dan `CHECK`, seperti di pelajaran tentang membuat tabel. Setiap aturan yang bisa kamu nyatakan sebagai constraint adalah bug yang tidak mungkin terjadi.

~~~sql run
CREATE TABLE tiers (
  tier         VARCHAR PRIMARY KEY,
  min_points   INTEGER NOT NULL,
  discount_pct INTEGER NOT NULL CHECK (discount_pct BETWEEN 0 AND 30)
);
CREATE TABLE members (
  customer_id INTEGER PRIMARY KEY REFERENCES customers (customer_id),
  tier        VARCHAR NOT NULL REFERENCES tiers (tier),
  joined_on   DATE NOT NULL
);

INSERT INTO tiers VALUES ('bronze', 0, 0), ('silver', 100, 5), ('gold', 300, 10);
INSERT INTO members VALUES (1, 'gold', '2025-03-01'), (2, 'bronze', '2025-04-10');

SELECT m.customer_id, c.name, m.tier, t.discount_pct
FROM members AS m
JOIN customers AS c ON c.customer_id = m.customer_id
JOIN tiers     AS t ON t.tier = m.tier;
~~~

Coba masukkan anggota dengan tingkat `'platinum'`: foreign key menolaknya. Di rancangan datar, salah ketik itu akan tersimpan.

## Kapan tidak menormalisasi

Bentuk normal untuk sistem yang banyak **menulis**: aplikasi, kasir, sistem pemesanan. Sistem analitis kebanyakan **membaca**, dan di sana komprominya terbalik: join yang lebih sedikit dan query yang lebih mudah lebih penting daripada menyimpan setiap fakta sekali. Itulah model dimensional di pelajaran berikutnya.

<!-- exercise: loyalty-model | Modelkan program loyalitas -->
Buat tabel `tiers` (`tier` teks sebagai primary key, `discount_pct` bilangan bulat, tidak NULL) dan `members` (`customer_id` sebagai primary key yang merujuk `customers`, `tier` merujuk `tiers`, tidak NULL). Masukkan tingkat `bronze` (0%), `silver` (5%), dan `gold` (10%). Jadikan setiap pelanggan yang `channel`-nya `'instagram'` anggota di `bronze`. Lalu kembalikan `tier`, `discount_pct`, dan jumlah `members` per tingkat, **termasuk tingkat tanpa anggota**, diurutkan berdasarkan `discount_pct`.

<!-- hint: `INSERT INTO members SELECT customer_id, 'bronze' FROM customers WHERE channel = 'instagram'` mengisi tabel dari sebuah query. -->
<!-- hint: Tingkat tanpa anggota harus tetap ada: mulai dari `tiers` dan `LEFT JOIN members`, lalu hitung `m.customer_id`. -->
<!-- /exercise -->

<!-- quiz -->
1. Sebuah tabel menyimpan kota setiap toko di setiap baris pesanan. Sebuah kota dikoreksi di sebagian baris saja. Apa namanya?
   - [x] Anomali update
   - [ ] Anomali insert
   - [ ] Join
   > Fakta yang disimpan berkali-kali bisa berubah di sebagian tempat saja.
2. Tabel mana yang melanggar bentuk normal pertama?
   - [ ] Satu baris per item pesanan
   - [x] Tabel pesanan dengan kolom berisi "Cold Brew, Croissant"
   - [ ] Tabel produk dengan kolom harga
   > 1NF mewajibkan satu nilai per sel; list tempatnya di baris-baris tabelnya sendiri.
3. Di `order_items` (key: order_id dan product_id), di mana tempat nama produk?
   - [ ] Di order_items, di samping kuantitas
   - [x] Di products, karena hanya bergantung pada produk, bukan pada seluruh key
   - [ ] Di orders
   > Itulah bentuk normal kedua: setiap kolom bergantung pada seluruh key.
4. Kenapa tabel analitis sering tidak dinormalisasi penuh?
   - [x] Tabel itu jauh lebih sering dibaca daripada ditulis, jadi join yang lebih sedikit lebih penting daripada menyimpan setiap fakta sekali
   - [ ] Analis tidak mengenal bentuk normal
   - [ ] Tabel yang dinormalisasi tidak bisa di-query
   > Rancangan terbaik bergantung pada apakah sistemnya lebih banyak menulis atau membaca.
<!-- /quiz -->
