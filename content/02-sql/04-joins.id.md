---
title: Menggabungkan tabel dengan JOIN
summary: Menggabungkan tabel lewat key-nya dengan INNER dan LEFT JOIN, alias tabel dan USING, join tiga atau empat tabel, mencari baris tanpa pasangan, dan jebakan fan-out yang menggelembungkan total.
---

## Kenapa data dipecah ke beberapa tabel

Sebuah pesanan butuh kota pelanggannya, area tokonya, dan nama produknya. Menyimpan semua itu di setiap baris pesanan berarti mengulang "Jakarta, Kemang" ratusan kali, dan toko yang berganti nama di satu tempat akan salah di tempat lain. Jadi data dipecah ke tabel-tabel yang saling menunjuk lewat key, dan **join** menyatukan kepingannya kembali saat kamu bertanya.

<!-- viz: kopi-erd -->

## INNER JOIN

Join menyebut dua tabel dan syarat yang memasangkan barisnya, hampir selalu "foreign key ini sama dengan primary key itu":

~~~sql run
SELECT o.order_id,
       o.ordered_at,
       s.city,
       s.area
FROM orders AS o
JOIN stores AS s ON s.store_id = o.store_id
ORDER BY o.order_id
LIMIT 5;
~~~

`o` dan `s` adalah **alias tabel**, nama pendek untuk tabelnya; `o.order_id` berarti kolom `order_id` milik `orders`. Saat kedua tabel punya kolom dengan nama yang sama, alias wajib dipakai, karena kalau tidak database tidak tahu mana yang kamu maksud.

`JOIN` saja berarti `INNER JOIN`: hanya pasangan yang cocok yang disimpan. Jika kolom key-nya bernama sama di kedua tabel, `USING (store_id)` adalah cara lebih singkat menulis syaratnya.

## Empat jenis join

<!-- viz: join-types -->

Dalam praktik kamu hampir selalu memakai `INNER JOIN` dan `LEFT JOIN` saja:

- **INNER JOIN** ketika setiap baris seharusnya punya pasangan, dan baris tanpa pasangan boleh hilang.
- **LEFT JOIN** ketika setiap baris tabel pertama (kiri) harus tetap ada, dengan NULL di tempat yang tidak punya pasangan.

## Join lebih dari dua tabel

Join bisa disambung. Setiap `JOIN` menambahkan satu tabel lagi ke baris yang sudah terbentuk. Pendapatan per kota mengikuti key dari `orders` ke `stores` dan dari `orders` ke `order_items`:

~~~sql run
SELECT s.city,
       SUM(i.quantity * i.unit_price) AS revenue
FROM orders AS o
JOIN stores      AS s ON s.store_id = o.store_id
JOIN order_items AS i ON i.order_id = o.order_id
WHERE o.status = 'completed'
GROUP BY s.city
ORDER BY revenue DESC;
~~~

## Baris tanpa pasangan

Untuk mencari baris yang **tidak** punya pasangan, pakai `LEFT JOIN` lalu simpan baris yang sisi kanannya kosong. Pola ini disebut **anti-join**:

~~~sql run
-- produk yang tidak pernah menjadi bagian dari pesanan selesai
SELECT p.name
FROM products AS p
LEFT JOIN order_items AS i ON i.product_id = p.product_id
LEFT JOIN orders      AS o ON o.order_id = i.order_id AND o.status = 'completed'
GROUP BY p.name
HAVING COUNT(o.order_id) = 0;
~~~

Setiap produk pernah terjual minimal sekali, jadi hasilnya kosong: hasil kosong juga sebuah jawaban.

Di `LEFT JOIN`, letak syarat itu penting. Syarat untuk tabel kanan di dalam `ON` menentukan pasangan mana yang cocok; syarat yang sama di `WHERE` berjalan setelah join dan membuang baris yang sisi kanannya NULL, diam-diam mengubah `LEFT JOIN` menjadi inner join.

## Jebakan fan-out

Join mengulang sebuah baris sekali untuk setiap pasangan yang cocok. Pesanan berisi tiga produk menjadi tiga baris setelah di-join dengan `order_items`. Apa pun yang lalu kamu hitung atau jumlahkan **per pesanan** akan terhitung tiga kali:

~~~sql run
SELECT COUNT(*)                   AS rows_after_join,
       COUNT(DISTINCT o.order_id) AS real_orders
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.order_id;
~~~

Sebelum memercayai total setelah join, tanyakan apa grain baris hasil join-nya. Jika kamu butuh angka di dua grain (pesanan dan item), agregatkan masing-masing di grain-nya sendiri dulu, lalu join hasilnya; pelajaran tentang subquery menunjukkan caranya.

<!-- exercise: store-revenue | Pendapatan per toko -->
Kembalikan `area`, `city`, dan `revenue` setiap toko (jumlah kuantitas dikali harga satuan dari pesanan yang **selesai**). Urutkan berdasarkan `revenue`, yang tertinggi lebih dulu.

<!-- hint: Join `orders` lewat `store_id` dan `order_items` lewat `order_id`, lalu kelompokkan dengan dua kolom toko. -->
<!-- hint: Hanya pesanan selesai: `WHERE o.status = 'completed'`. -->
<!-- /exercise -->

<!-- exercise: never-ordered | Pelanggan yang tidak pernah memesan -->
Cari pelanggan yang **sama sekali tidak punya pesanan**. Kembalikan `customer_id` dan `name`, diurutkan berdasarkan `customer_id`.

<!-- hint: Inner join membuang tepat pelanggan yang kamu cari. Pakai `LEFT JOIN`. -->
<!-- hint: Setelah left join, pelanggan tanpa pesanan punya NULL di setiap kolom `orders`: `WHERE o.order_id IS NULL`. -->
<!-- /exercise -->

<!-- exercise: best-sellers | Produk terlaris -->
Kembalikan lima produk dengan **kuantitas terjual** tertinggi di pesanan selesai: `name` dan `quantity` (jumlah `order_items.quantity`). Urutkan berdasarkan `quantity` dari besar ke kecil, lalu `name`.

<!-- hint: Kamu butuh tiga tabel: `order_items` untuk kuantitas, `products` untuk nama, `orders` untuk status. -->
<!-- hint: Kelompokkan dengan `p.name` dan jumlahkan `i.quantity`. -->
<!-- /exercise -->

<!-- quiz -->
1. Pesanan 1001 punya tiga baris di `order_items`. Berapa baris yang dihasilkannya di `orders JOIN order_items`?
   - [ ] Satu
   - [x] Tiga
   - [ ] Empat
   > Join menghasilkan satu baris untuk setiap pasangan yang cocok.
2. Kamu ingin setiap toko, termasuk toko baru yang belum punya pesanan. Join mana?
   - [ ] `stores INNER JOIN orders`
   - [x] `stores LEFT JOIN orders`
   - [ ] `orders LEFT JOIN stores`
   > LEFT JOIN menyimpan setiap baris tabel kiri; toko baru mendapat NULL untuk pesanannya.
3. Di `customers c LEFT JOIN orders o ON ...`, syarat mana yang hanya menyimpan pelanggan tanpa pesanan?
   - [ ] `WHERE o.order_id = 0`
   - [x] `WHERE o.order_id IS NULL`
   - [ ] `WHERE c.customer_id IS NULL`
   > Pelanggan tanpa pasangan mendapat NULL di semua kolom sisi kanan.
4. Setelah orders di-join ke order_items, `COUNT(*)` memberi 996 padahal ada 600 pesanan. Apa yang terjadi?
   - [ ] Join kehilangan baris
   - [x] Fan-out: setiap pesanan diulang sekali per item
   - [ ] Sebagian pesanan tidak sengaja tercatat dua kali di data
   > Hitung pesanan dengan COUNT(DISTINCT o.order_id), atau hitung sebelum join.
5. LEFT JOIN dengan `WHERE o.status = 'completed'` tidak mengembalikan pelanggan tanpa pesanan. Kenapa?
   - [x] WHERE berjalan setelah join dan membuang baris yang o.status-nya NULL, yaitu tepat pelanggan-pelanggan itu
   - [ ] LEFT JOIN tidak pernah menyimpan baris tanpa pasangan
   - [ ] status bukan kolom orders
   > Taruh syarat untuk tabel kanan di klausa ON agar baris tanpa pasangan tetap ada.
<!-- /quiz -->
