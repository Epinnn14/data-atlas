---
title: Orkestrasi: menjadwalkan pipeline
summary: Pipeline sebagai directed acyclic graph berisi task, penjadwalan dan dependensi, retry, peringatan dan backfill, apa yang dilakukan Airflow, Dagster, dan Prefect, serta menghitung sendiri urutan jalan yang sah.
---

## Cron job tidak cukup

Pipeline pertama sering berupa script yang dijalankan setiap malam oleh penjadwal seperti cron. Itu berjalan sampai ada dua puluh script: model penjualan harus menunggu ekstrak pesanan, pembaruan dashboard harus menunggu model penjualan, kegagalan jam 2 pagi harus menghentikan semua yang di hilir dan membangunkan seseorang, dan Selasa lalu harus dijalankan ulang setelah perbaikan bug. **Orkestrator** menangani semua itu.

## Pipeline adalah graf

Setiap langkah adalah **task**; sebuah task bisa bergantung pada task lain. Bersama-sama mereka membentuk **directed acyclic graph** (DAG): berarah karena dependensi punya arah, asiklik karena sebuah task tidak pernah boleh bergantung, bahkan secara tidak langsung, pada dirinya sendiri.

<!-- viz: pipeline-dag -->

Orkestrator menjalankan sebuah task ketika semua task di hulunya sudah berhasil, menjalankan task yang independen secara paralel, dan ketika sebuah task gagal, hanya menghentikan yang bergantung padanya.

## Yang diberikan orkestrator

- **Jadwal**: jalan setiap hari jam 02.00, setiap jam, atau ketika sebuah file datang.
- **Retry**: coba lagi task yang gagal beberapa kali dengan jeda; banyak kegagalan hanya gangguan jaringan.
- **Peringatan**: beri tahu seseorang ketika jatah retry habis.
- **Backfill**: jalankan pipeline untuk tanggal-tanggal yang sudah lewat, misalnya setelah memperbaiki bug atau menambah tabel baru. Ini hanya berhasil jika setiap run memproses **tanggalnya sendiri**, diberikan sebagai parameter, dan idempoten (pelajaran sebelumnya).
- **Riwayat dan log**: run mana yang melakukan apa, berapa lama, di mana gagalnya.

**Apache Airflow** paling banyak dipakai; DAG-nya berupa file Python. **Dagster** mengatur pipeline di sekitar aset data yang dihasilkannya, dan **Prefect** di sekitar fungsi Python. Warehouse cloud juga punya penjadwal sendiri, dan job dbt sering dijalankan oleh salah satunya.

Sebuah task di Airflow kira-kira seperti ini (ditampilkan, tidak dijalankan di sini):

```python
with DAG("kopi_kita_daily", schedule="0 2 * * *", start_date=datetime(2025, 1, 1), catchup=True):
    extract = PythonOperator(task_id="extract_orders", python_callable=extract_orders)
    stage = SQLExecuteQueryOperator(task_id="stg_orders", sql="sql/stg_orders.sql")
    test = SQLExecuteQueryOperator(task_id="test_fact", sql="sql/test_fact.sql")
    extract >> stage >> test
```

`>>` menyatakan dependensinya; `catchup=True` menyuruh Airflow melakukan backfill untuk setiap hari sejak tanggal mulai.

## Menghitung urutan jalan

Di balik layar, orkestrator butuh urutan di mana setiap task datang setelah dependensinya: **urutan topologis**. Metode klasiknya (algoritma Kahn) berulang kali mengambil task yang semua dependensinya sudah selesai:

~~~python run
deps = {
    "extract_orders": [], "extract_items": [], "stg_orders": ["extract_orders"],
    "stg_items": ["extract_items"], "fact_sales": ["stg_orders", "stg_items"], "dashboard": ["fact_sales"],
}
done, order = set(), []
while len(order) < len(deps):
    ready = sorted(t for t, d in deps.items() if t not in done and all(x in done for x in d))
    print("ready now:", ready)
    order.append(ready[0])
    done.add(ready[0])
print(order)
~~~

Jika pada suatu saat tidak ada task yang siap padahal masih ada task tersisa, task-task itu saling bergantung secara melingkar: grafnya punya **siklus** dan tidak bisa dijalankan. Orkestrator menolak DAG seperti itu saat dimuat.

<!-- exercise: run-order | Urutan topologis -->
Tulis `run_order(deps)` yang menerima dictionary yang memetakan setiap task ke list task yang menjadi dependensinya, lalu mengembalikan list semua task di mana setiap task datang setelah semua dependensinya. Ketika beberapa task siap bersamaan, ambil dengan **urutan abjad**, satu per satu. Jika grafnya punya siklus, munculkan `ValueError`.

~~~checks
rantai dijalankan menurut dependensi, bukan urutan abjad
pipeline Kopi Kita
siklus memunculkan ValueError
~~~

<!-- hint: Simpan himpunan task yang sudah selesai. Di setiap putaran, daftarkan task belum selesai yang semua dependensinya sudah selesai, urutkan, lalu ambil yang pertama. -->
<!-- hint: Jika daftar itu kosong padahal masih ada task, berarti ada siklus. -->
<!-- /exercise -->

<!-- quiz -->
1. Kenapa graf pipeline harus asiklik?
   - [x] Siklus berarti sebuah task menunggu, langsung atau tidak langsung, dirinya sendiri, jadi tidak ada urutan untuk menjalankannya
   - [ ] Siklus membuat graf lebih sulit digambar
   - [ ] Orkestrator tidak bisa menangani lebih dari satu dependensi
   > Dengan siklus, tidak ada task di dalamnya yang bisa mulai.
2. Task stg_orders gagal. Apa yang harus dilakukan orkestrator dengan stg_items, yang tidak bergantung padanya?
   - [ ] Hentikan juga
   - [x] Jalankan seperti biasa; hanya task di hilir kegagalan yang menunggu
   - [ ] Jalankan dua kali
   > Kegagalan menahan turunannya, bukan yang lain.
3. Apa yang memungkinkan backfill?
   - [ ] Menjalankan pipeline lebih cepat
   - [x] Setiap run memproses tanggal yang diberikan kepadanya, dan pemuatannya idempoten
   - [ ] Menghapus warehouse dulu
   > Lalu tanggal mana pun di masa lalu bisa dijalankan, atau dijalankan ulang, tanpa efek samping.
4. Sebuah task gagal karena gangguan jaringan sesaat. Apa yang menanganinya tanpa membangunkan siapa pun?
   - [x] Retry otomatis dengan jeda
   - [ ] Backfill
   - [ ] Menghapus task-nya
   > Beri tahu orang hanya ketika jatah retry habis.
<!-- /quiz -->
