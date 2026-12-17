// Plain-language notes for the SQL (DuckDB), Python and pandas errors learners meet most often. Each note says what
// the message usually means here and what to try; the original message is always shown as well.
import { tr } from "./i18n.ts";
interface Rule { test: RegExp; note: (m: RegExpMatchArray) => string }

const RULES: Rule[] = [
  { test: /Referenced column "?([\w.]+)"? not found/,
    note: (m) => tr(`There is no column called ${m[1]} in the tables after FROM. Check the spelling (the candidates DuckDB lists are close matches), and that the table holding it is joined in.`, `Tidak ada kolom bernama ${m[1]} di tabel setelah FROM. Periksa ejaannya (kandidat yang disebut DuckDB adalah yang paling mirip), dan pastikan tabel yang memuatnya sudah di-join.`) },
  { test: /Table with name (\w+) does not exist/,
    note: (m) => tr(`There is no table ${m[1]}. The sample tables are stores, customers, products, orders, order_items, events and raw_customers; a table made in an earlier run is gone, because every run starts from fresh data.`, `Tidak ada tabel ${m[1]}. Tabel contohnya adalah stores, customers, products, orders, order_items, events, dan raw_customers; tabel yang dibuat di run sebelumnya sudah hilang, karena setiap run mulai dari data baru.`) },
  { test: /must appear in the GROUP BY clause or must be part of an aggregate function/,
    note: () => tr("With GROUP BY, every selected column must either be one of the grouping columns or be inside an aggregate such as COUNT, SUM or AVG: one row per group cannot show many different values. Add the column to GROUP BY, or wrap it in an aggregate.", "Dengan GROUP BY, setiap kolom yang dipilih harus menjadi kolom pengelompokan atau berada di dalam agregat seperti COUNT, SUM, atau AVG: satu baris per grup tidak bisa menampilkan banyak nilai berbeda. Tambahkan kolom itu ke GROUP BY, atau bungkus dengan agregat.") },
  { test: /WHERE clause cannot contain aggregates/,
    note: () => tr("WHERE filters rows before they are grouped, so it cannot use COUNT or SUM. To filter groups by an aggregate, use HAVING after GROUP BY.", "WHERE menyaring baris sebelum dikelompokkan, jadi tidak bisa memakai COUNT atau SUM. Untuk menyaring grup berdasarkan agregat, pakai HAVING setelah GROUP BY.") },
  { test: /Ambiguous reference to column name "?(\w+)"?/,
    note: (m) => tr(`More than one joined table has a column ${m[1]}. Say which one with its table name or alias, such as o.${m[1]}.`, `Lebih dari satu tabel yang di-join punya kolom ${m[1]}. Sebutkan yang mana dengan nama tabel atau alias-nya, misalnya o.${m[1]}.`) },
  { test: /Parser Error: syntax error at or near "?([^"\n]*)"?/,
    note: (m) => tr(`DuckDB could not read the query near ${m[1] || "the end"}. Look for a missing comma between columns, a comma before FROM, an unclosed bracket or quote, or clauses in the wrong order (SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT).`, `DuckDB tidak bisa membaca query di dekat ${m[1] || "akhir"}. Cari koma yang hilang di antara kolom, koma sebelum FROM, kurung atau kutip yang belum ditutup, atau klausa yang urutannya salah (SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT).`) },
  { test: /Conversion Error: Could not convert string '([^']*)' to (\w+)/,
    note: (m) => tr(`The text '${m[1]}' cannot become a ${m[2]}. Clean or filter such values first, or use TRY_CAST, which gives NULL instead of an error.`, `Teks '${m[1]}' tidak bisa diubah menjadi ${m[2]}. Bersihkan atau saring nilai seperti itu dulu, atau pakai TRY_CAST, yang memberi NULL alih-alih error.`) },
  { test: /Constraint Error: (Duplicate key|PRIMARY KEY)/i,
    note: () => tr("A row with the same primary key already exists. A primary key must be unique: use a new id, or UPDATE the existing row.", "Sudah ada baris dengan primary key yang sama. Primary key harus unik: pakai id baru, atau UPDATE baris yang sudah ada.") },
  { test: /Constraint Error: NOT NULL constraint failed: (\S+)/,
    note: (m) => tr(`${m[1]} may not be empty. Give it a value in the INSERT.`, `${m[1]} tidak boleh kosong. Beri nilai di INSERT.`) },
  { test: /Constraint Error: Violates foreign key constraint/,
    note: () => tr("The row points to a row that does not exist (or is still pointed to, when deleting). Insert the parent row first, or delete the rows that point to it first.", "Baris itu menunjuk ke baris yang tidak ada (atau masih ditunjuk, saat menghapus). Masukkan baris induknya dulu, atau hapus dulu baris yang menunjuk ke sana.") },
  { test: /No function matches the given name and argument types '(\w+)\(/,
    note: (m) => tr(`${m[1]} does not accept values of these types. Often a column is text where a number or date is needed: CAST it first, for example CAST(x AS INTEGER) or x::DATE.`, `${m[1]} tidak menerima nilai dengan tipe ini. Sering kali sebuah kolom berisi teks padahal yang dibutuhkan angka atau tanggal: CAST dulu, misalnya CAST(x AS INTEGER) atau x::DATE.`) },
  { test: /KeyError: '(\w+)'/,
    note: (m) => tr(`There is no column (or key) '${m[1]}'. Print df.columns to see the exact names; spaces and letter case count.`, `Tidak ada kolom (atau kunci) '${m[1]}'. Cetak df.columns untuk melihat nama persisnya; spasi dan huruf besar kecil berpengaruh.`) },
  { test: /name 'pd' is not defined/,
    note: () => tr("pandas is not imported in this code. Add import pandas as pd at the top.", "pandas belum diimpor di kode ini. Tambahkan import pandas as pd di bagian atas.") },
  { test: /operands could not be broadcast together with shapes? (\S+) (\S+)/,
    note: (m) => tr(`Two arrays with shapes ${m[1]} and ${m[2]} were combined element by element. Lined up from the right, each pair of sizes must be equal or one of them must be 1. Print the .shape of both, and reshape one (for example x[:, None] or x.reshape(-1, 1)) if a dimension is missing.`, `Dua array dengan shape ${m[1]} dan ${m[2]} digabung per elemen. Disejajarkan dari kanan, setiap pasangan ukuran harus sama atau salah satunya 1. Cetak .shape keduanya, lalu ubah bentuk salah satunya (misalnya x[:, None] atau x.reshape(-1, 1)) jika ada dimensi yang kurang.`) },
  { test: /matmul: Input operand \d+ has a mismatch in its core dimension|shapes \(.*\) and \(.*\) not aligned/,
    note: () => tr("For A @ B (or np.dot), the number of columns of A must equal the number of rows of B. Print both shapes; often one of them needs a transpose (.T).", "Untuk A @ B (atau np.dot), banyak kolom A harus sama dengan banyak baris B. Cetak kedua shape-nya; sering salah satunya perlu ditranspos (.T).") },
  { test: /cannot reshape array of size (\d+) into shape (\S+)/,
    note: (m) => tr(`reshape keeps every element, so the new shape ${m[2]} must hold exactly ${m[1]} of them. Use -1 for the one size you want NumPy to work out.`, `reshape mempertahankan semua elemen, jadi shape baru ${m[2]} harus memuat tepat ${m[1]} elemen. Pakai -1 untuk satu ukuran yang ingin dihitungkan NumPy.`) },
  { test: /index (-?\d+) is out of bounds for axis (\d+) with size (\d+)/,
    note: (m) => tr(`Axis ${m[2]} has ${m[3]} entries, numbered 0 to ${Number(m[3]) - 1}, so index ${m[1]} does not exist. Check the loop range or the axis you index.`, `Axis ${m[2]} punya ${m[3]} entri, bernomor 0 sampai ${Number(m[3]) - 1}, jadi indeks ${m[1]} tidak ada. Periksa rentang loop atau axis yang kamu indeks.`) },
  { test: /too many indices for array/,
    note: () => tr("The array has fewer dimensions than the indices you gave: a 1-D array takes a[i], not a[i, j]. Print .ndim and .shape to see what you have.", "Array-nya punya dimensi lebih sedikit daripada indeks yang kamu berikan: array 1-D memakai a[i], bukan a[i, j]. Cetak .ndim dan .shape untuk melihat isinya.") },
  { test: /truth value of an array with more than one element is ambiguous/,
    note: () => tr("if, and, or and not need one True or False, but a comparison of arrays gives one per element. Use .any() or .all(), and & | ~ (with parentheses) to combine conditions element by element.", "if, and, or, dan not butuh satu True atau False, tetapi perbandingan array memberi satu per elemen. Pakai .any() atau .all(), dan & | ~ (dengan kurung) untuk menggabungkan kondisi per elemen.") },
  { test: /setting an array element with a sequence|inhomogeneous shape/,
    note: () => tr("np.array got lists of different lengths, so the result would not be a rectangle. Check that every row has the same number of values.", "np.array menerima list dengan panjang berbeda, jadi hasilnya tidak berbentuk persegi panjang. Periksa bahwa setiap baris punya jumlah nilai yang sama.") },
  { test: /only integer scalar arrays can be converted|arrays used as indices must be of integer|indices must be integers/,
    note: () => tr("Indices must be whole numbers. A value computed with / or np.floor is a float: convert it with int(...) or .astype(int).", "Indeks harus bilangan bulat. Nilai yang dihitung dengan / atau np.floor bertipe float: ubah dengan int(...) atau .astype(int).") },
  { test: /'NoneType' object|NoneType/,
    note: () => tr("Something is None where a value was expected. The usual cause is a function that computes a result but never returns it: check that every path ends with return.", "Ada yang bernilai None padahal seharusnya berisi nilai. Penyebab yang biasa: fungsi menghitung hasil tetapi tidak pernah mengembalikannya. Periksa bahwa setiap jalur berakhir dengan return.") },
  { test: /object is not callable/,
    note: () => tr("Something that is not a function was called with (). A common cause is a variable that hides a function, such as sum = ... or max = ..., or a missing * between a number and a bracket.", "Sesuatu yang bukan fungsi dipanggil dengan (). Penyebab umum: variabel yang menutupi fungsi, seperti sum = ... atau max = ..., atau * yang hilang di antara angka dan kurung.") },
  { test: /name 'np' is not defined/,
    note: () => tr("NumPy is not imported in this code. Add import numpy as np at the top.", "NumPy belum diimpor di kode ini. Tambahkan import numpy as np di bagian atas.") },
  { test: /NameError: name '(\w+)' is not defined/,
    note: (m) => tr(`Python does not know the name ${m[1]}. Check the spelling, and that it is defined (or imported) before this line runs.`, `Python tidak mengenal nama ${m[1]}. Periksa ejaannya, dan pastikan nama itu didefinisikan (atau diimpor) sebelum baris ini berjalan.`) },
  { test: /IndentationError|TabError/,
    note: () => tr("The indentation does not match: every line in a block needs the same number of spaces, and a line ending in : needs an indented block after it.", "Indentasinya tidak cocok: setiap baris dalam satu blok butuh jumlah spasi yang sama, dan baris yang diakhiri : butuh blok berindentasi sesudahnya.") },
  { test: /SyntaxError/,
    note: () => tr("Python could not read the code. Look at the line shown, and the one before it, for a missing bracket, colon or quote.", "Python tidak bisa membaca kodenya. Lihat baris yang ditunjukkan, dan baris sebelumnya, untuk kurung, titik dua, atau tanda kutip yang hilang.") },
  { test: /ZeroDivisionError|divide by zero/,
    note: () => tr("A division by zero. For probabilities and normalising, add a small epsilon to the denominator or guard the case where it is 0.", "Pembagian dengan nol. Untuk probabilitas dan normalisasi, tambahkan epsilon kecil ke penyebut atau tangani kasus ketika penyebutnya 0.") },
  { test: /invalid value encountered|RuntimeWarning: overflow/,
    note: () => tr("The calculation produced nan or inf, for example 0/0, log(0) or exp of a large number. Clip the input (np.clip) or use the stable form from the lesson, such as subtracting the maximum before exp.", "Perhitungannya menghasilkan nan atau inf, misalnya 0/0, log(0), atau exp dari angka besar. Batasi input-nya (np.clip) atau pakai bentuk stabil dari pelajaran, seperti mengurangi nilai maksimum sebelum exp.") },
  { test: /KeyError: (.+)/,
    note: (m) => tr(`The dictionary has no key ${m[1].trim()}. Use d.get(key, default) or check with key in d first.`, `Dictionary itu tidak punya kunci ${m[1].trim()}. Pakai d.get(kunci, bawaan) atau periksa dulu dengan kunci in d.`) },
];

export function friendlyNote(message: string): string | null {
  for (const r of RULES) {
    const m = message.match(r.test);
    if (m) return r.note(m);
  }
  return null;
}
