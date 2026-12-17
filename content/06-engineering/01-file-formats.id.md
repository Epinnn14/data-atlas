---
title: Format file: CSV, JSON, dan Parquet
summary: Bagaimana data berpindah antar sistem: CSV dan jebakannya, membacanya dengan tipe yang dinyatakan, JSON bersarang dari API dan meratakannya menjadi baris, serta kenapa format berorientasi kolom seperti Parquet menjadi standar analitik.
---

## Data datang sebagai file

Sebelum data bisa dimodelkan, ia harus datang dulu. Sebagian besar datang sebagai file: ekspor dari aplikasi, daftar harga pemasok, event dari aplikasi, dump harian dari penyedia pembayaran. Tugas pertama seorang data engineer adalah membaca file-file itu dengan benar, setiap hari, bahkan ketika file-nya berubah.

## CSV: sederhana, dan penuh jebakan

CSV adalah teks biasa dengan satu baris per baris data. Semua alat bisa membacanya, dan itulah kekuatannya. Ia tidak punya tipe, tidak punya standar untuk tanggal atau desimal, dan punya beberapa dialek (koma atau titik koma, tanda kutip, ada header atau tidak). `read_csv` milik DuckDB mengendus dialeknya dan menebak tipe:

~~~sql run
DESCRIBE SELECT * FROM read_csv('raw_customers.csv');
~~~

Tebakannya menjadikan `customer_id` angka dan membiarkan `signup_date` sebagai teks, karena dua format tercampur. Tebakan berubah ketika datanya berubah: file yang kebetulan semua nomor teleponnya berupa digit mungkin dibaca sebagai angka bulan depan, dan nol di depannya hilang. Di pipeline, **nyatakan tipenya**, dan baca kolom bermasalah sebagai teks untuk dibersihkan sendiri:

~~~sql run
SELECT *
FROM read_csv('raw_customers.csv', header = true,
              columns = {'customer_id': 'VARCHAR', 'name': 'VARCHAR', 'city': 'VARCHAR',
                         'signup_date': 'VARCHAR', 'phone': 'VARCHAR'})
LIMIT 5;
~~~

`COPY ... TO` menulis ke arah sebaliknya, dengan dialek yang kamu pilih:

~~~sql run
COPY (SELECT store_id, city, area FROM stores) TO 'stores_export.csv' (HEADER, DELIMITER ';');
SELECT * FROM read_csv('stores_export.csv', delim = ';', header = true);
~~~

## JSON: data bersarang dari API

API web dan aplikasi mengirim **JSON**: objek dengan field bernama, yang bisa berisi list dan objek lain. Pesanan dari aplikasi pesan-antar bisa terlihat seperti ini, dengan pelanggan dan item bersarang di dalamnya:

~~~python run
import json
import pandas as pd

payload = """[
  {"id": "GF-1", "placed": "2025-12-01T09:12:00", "customer": {"id": 18, "city": "Surabaya"},
   "items": [{"sku": "COLD-BREW", "qty": 1, "price": 35000}, {"sku": "CROISSANT", "qty": 2, "price": 26000}]},
  {"id": "GF-2", "placed": "2025-12-01T09:40:00", "customer": {"id": 77, "city": "Jakarta"},
   "items": [{"sku": "LATTE", "qty": 1, "price": 32000}]}
]"""
orders = json.loads(payload)
lines = pd.json_normalize(orders, record_path="items", meta=["id", "placed", ["customer", "city"]])
print(lines)
~~~

`json_normalize` mengubah struktur bersarang menjadi tabel: `record_path` menyebut list yang menjadi baris (satu per item), dan `meta` mendaftar field dari induknya yang diulang di setiap baris. Ini normalisasi yang sama seperti di pelajaran pemodelan, dikerjakan saat data datang.

## Parquet dan penyimpanan kolom

Untuk analitik, file biasanya disimpan sebagai **Parquet** (atau ORC). Perbedaannya dari CSV ada pada susunannya:

<!-- viz: row-column -->

- **Kolumnar**: nilai satu kolom disimpan bersama, jadi query yang memakai tiga dari tiga puluh kolom hanya membaca sepersepuluh file.
- **Bertipe**: skemanya ikut bersama data; tidak ada tebakan.
- **Terkompresi**: nilai-nilai yang mirip berdampingan terkompresi sangat baik. File Parquet sering 5 sampai 10 kali lebih kecil daripada CSV yang sama.
- **Dengan statistik**: setiap blok mencatat nilai minimum dan maksimum setiap kolom, jadi query untuk Desember bisa melewati blok yang hanya berisi Januari.

Efek kompresinya mudah dilihat bahkan tanpa Parquet: nilai yang sama terkompresi lebih baik ketika dikelompokkan per kolom.

~~~python run
import zlib
import pandas as pd

orders = pd.read_csv("orders.csv")
by_row = orders.to_csv(index=False).encode()
by_column = "\n".join(",".join(map(str, orders[c])) for c in orders.columns).encode()
print("row layout    ", len(zlib.compress(by_row)), "bytes compressed")
print("column layout ", len(zlib.compress(by_column)), "bytes compressed")
~~~

Tabel besar dipecah menjadi banyak file, sering kali **dipartisi** ke folder-folder berdasarkan kolom yang sering dipakai untuk menyaring, seperti `date=2025-12-01/`. Query untuk satu hari lalu cukup membuka satu folder. Data lake, lakehouse, dan warehouse semuanya dibangun di atas ide-ide ini.

<!-- exercise: flatten-api | Ratakan respons API -->
Tulis `flatten(orders)` yang menerima list dictionary pesanan berbentuk seperti contoh (masing-masing dengan `id`, `placed`, objek `customer`, dan list `items`) dan mengembalikan DataFrame dengan **satu baris per item** dan tepat kolom-kolom ini, dengan urutan ini: `order_id`, `placed`, `customer_city`, `sku`, `qty`, `price`, `line_total` (qty dikali price).

~~~checks
satu baris per item: 3 baris
tujuh kolom, berurutan
setiap item membawa pesanan dan kotanya, serta total barisnya
~~~

<!-- hint: `pd.json_normalize(orders, record_path="items", meta=["id", "placed", ["customer", "city"]])` memberi satu baris per item; kota yang bersarang datang sebagai `customer.city`. -->
<!-- hint: Ganti nama kolomnya, tambahkan `line_total`, lalu pilih kolom dengan urutan yang diminta. -->
<!-- /exercise -->

<!-- quiz -->
1. Kenapa pipeline sebaiknya menyatakan tipe kolom alih-alih membiarkan pembaca CSV menebak?
   - [x] Tebakan bergantung pada datanya dan bisa berubah dari satu file ke file berikutnya, misalnya membuang nol di depan
   - [ ] Menebak lebih lambat
   - [ ] Pembaca CSV tidak bisa menebak tipe
   > Pipeline harus membaca file hari ini dan file bulan depan dengan cara yang sama.
2. Apa yang dilakukan `record_path="items"` di `json_normalize`?
   - [ ] Menghapus item
   - [x] Membuat satu baris per elemen list items
   - [ ] Mengurutkan berdasarkan items
   > Field induk yang didaftar di meta diulang di setiap baris item.
3. Kenapa Parquet lebih cepat daripada CSV untuk `SELECT SUM(amount)`?
   - [x] Ia menyimpan setiap kolom terpisah, jadi hanya kolom amount yang dibaca, dan terkompresi
   - [ ] File Parquet berupa teks
   - [ ] Parquet mengurutkan datanya
   > Susunan kolumnar dan kompresi berarti jauh lebih sedikit byte yang dibaca.
4. Sebuah tabel dipartisi ke folder-folder berdasarkan tanggal. Apa yang dipercepat?
   - [ ] Setiap query sama rata
   - [x] Query yang menyaring berdasarkan tanggal, karena hanya membuka folder yang dibutuhkan
   - [ ] Menulis kolom baru
   > Partisi berdasarkan apa yang dipakai orang untuk menyaring.
<!-- /quiz -->
