---
title: Uji A/B dan signifikansi statistik
summary: Membandingkan dua versi secara adil dengan eksperimen acak, hipotesis nol dan p-value, uji untuk dua tingkat konversi, berapa pengunjung yang dibutuhkan sebuah uji, dan kesalahan yang membuat uji A/B berbohong.
---

## Apakah perubahannya berhasil?

Tim aplikasi Kopi Kita membuat tombol checkout baru. Seminggu setelah rilis, 21,5% pengunjung yang sampai di checkout membayar, naik dari 20% minggu sebelumnya. Apakah tombolnya penyebabnya? Mungkin. Minggu setelah rilis juga minggu gajian, dan sebuah promo baru dimulai. Membandingkan **sebelum dan sesudah** mencampur perubahan itu dengan semua hal lain yang ikut berubah.

**Uji A/B** menghilangkan masalah itu: pada periode yang sama, setiap pengunjung ditempatkan **secara acak** ke versi lama (A) atau versi baru (B). Pengacakan membuat kedua kelompok sama dalam segala hal lain, secara rata-rata, sehingga perbedaan hasil bisa dikaitkan dengan tombolnya.

## Mungkinkah itu kebetulan?

Bahkan dengan dua versi yang identik, kedua kelompok tidak akan berkonversi pada tingkat yang persis sama; variasi acak saja sudah membuat keduanya sedikit berbeda. Jadi pertanyaannya: apakah perbedaannya lebih besar daripada yang biasa dihasilkan kebetulan?

Statistik menjawabnya dari arah sebaliknya. Andaikan **hipotesis nol**, bahwa B tidak membuat perbedaan. **p-value** adalah peluang melihat perbedaan setidaknya sebesar yang teramati jika itu benar. p-value yang kecil berarti datanya akan mengejutkan tanpa efek yang nyata. Menurut kebiasaan, p < 0,05 disebut **signifikan secara statistik**.

<!-- viz: ab-test -->

Geser slidernya: perbedaan 2 poin yang sama hanyalah noise dengan 400 pengunjung per versi dan meyakinkan dengan 4 000. Signifikansi bergantung pada besar efek **dan** banyaknya data.

## Uji untuk dua tingkat konversi

Dengan $x_A$ konversi dari $n_A$ pengunjung dan $x_B$ dari $n_B$, tingkatnya adalah $p_A = x_A / n_A$ dan $p_B = x_B / n_B$. Di bawah hipotesis nol keduanya berbagi tingkat gabungan $\hat p = (x_A + x_B)/(n_A + n_B)$, dan selisihnya dibagi standard error-nya kira-kira berdistribusi normal standar:

<!-- formula: Uji z dua proporsi -->
$$z = \frac{p_B - p_A}{\sqrt{\hat p (1 - \hat p)\left(\frac{1}{n_A} + \frac{1}{n_B}\right)}}$$

p-value dua sisi adalah peluang sebuah nilai normal standar lebih jauh dari 0 daripada $|z|$. `math.erf` di Python memberi distribusi normal tanpa library apa pun: $\Phi(x) = \tfrac12\left(1 + \operatorname{erf}(x/\sqrt 2)\right)$.

~~~python run
import math

def phi(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))

xa, na, xb, nb = 400, 2000, 455, 2000
pa, pb = xa / na, xb / nb
pool = (xa + xb) / (na + nb)
z = (pb - pa) / math.sqrt(pool * (1 - pool) * (1 / na + 1 / nb))
p = 2 * (1 - phi(abs(z)))
print(f"A {pa:.1%}  B {pb:.1%}  z = {z:.2f}  p = {p:.3f}")
~~~

Laporkan juga selisihnya bersama interval kepercayaannya, bukan hanya p-value: "B berkonversi 2,75 poin lebih baik (CI 95% 0,2 sampai 5,3)" memberi tahu bisnis seberapa besar efeknya mungkin, sesuatu yang tidak dikatakan "p = 0,04".

## Berapa pengunjung?

Tentukan ukuran uji **sebelum** memulai. Semakin kecil efek yang ingin dideteksi, semakin banyak data yang dibutuhkan, kira-kira kuadratnya: efek separuh butuh pengunjung empat kali lipat. Untuk tingkat signifikansi 5% dan **power** 80% (peluang mendeteksi efek nyata sebesar itu), rumus standar per kelompok adalah

<!-- formula: Ukuran sampel per kelompok untuk dua proporsi -->
$$n = \frac{(1.96 + 0.84)^2 \left(p_A(1-p_A) + p_B(1-p_B)\right)}{(p_B - p_A)^2}$$

## Bagaimana uji A/B bisa salah

- **Mengintip.** Memeriksa setiap hari lalu berhenti saat pertama kali p < 0,05 membuat pemenang palsu jauh lebih sering dari 5%. Tetapkan ukuran sampel dulu, lalu lihat sekali.
- **Banyak metrik.** Uji dua puluh metrik dan satu akan "signifikan" karena kebetulan. Pilih metrik utama sebelum uji.
- **Signifikan bukan berarti penting.** Dengan jutaan pengguna, selisih 0,01 poin bisa signifikan dan tidak bernilai apa pun. Lihat besar efeknya.
- **Tidak signifikan bukan berarti "tidak ada efek".** Bisa jadi ujinya terlalu kecil untuk melihatnya.
- **Pengacakan yang rusak.** Jika ukuran kelompok jauh lebih berbeda daripada yang wajar karena kebetulan (sample ratio mismatch), ada yang salah dalam penempatannya; jangan percayai hasilnya.

<!-- exercise: z-test | Uji z dua proporsi -->
Tulis `two_proportion_test(xa, na, xb, nb)` yang mengembalikan dictionary berisi:

- `"diff"`: $p_B - p_A$,
- `"z"`: statistik z dengan tingkat gabungan, seperti di rumus,
- `"p"`: p-value dua sisi.

Pakai `math` saja.

~~~checks
400/2000 melawan 455/2000 menghasilkan z sekitar 2,12 dan p sekitar 0,034
tingkat yang sama menghasilkan z = 0 dan p = 1
menukar A dan B membalik tanda z, bukan p-value
~~~

<!-- hint: Tingkat gabungannya `(xa + xb) / (na + nb)`; penyebutnya `math.sqrt(pool * (1 - pool) * (1 / na + 1 / nb))`. -->
<!-- hint: `phi(x) = 0.5 * (1 + math.erf(x / math.sqrt(2)))` dan `p = 2 * (1 - phi(abs(z)))`. -->
<!-- /exercise -->

<!-- exercise: sample-size | Rencanakan ukuran uji -->
Tulis `sample_size(pa, pb)` yang mengembalikan jumlah pengunjung yang dibutuhkan **per kelompok**, dibulatkan **ke atas** ke bilangan bulat, dengan rumus dari pelajaran (signifikansi 5%, power 80%, jadi konstantanya 1,96 dan 0,84).

~~~checks
mendeteksi 20% ke 22% butuh 6 500 pengunjung per kelompok
efek separuh butuh pengunjung sekitar empat kali lipat
mengembalikan bilangan bulat
~~~

<!-- hint: `math.ceil` membulatkan ke atas. -->
<!-- /exercise -->

<!-- quiz -->
1. Kenapa uji A/B menempatkan pengunjung secara acak alih-alih membandingkan sebelum dan sesudah?
   - [x] Pengacakan membuat kelompoknya sama dalam hal lain, sehingga perbedaannya bisa dikaitkan dengan perubahan
   - [ ] Penempatan acak memberi sampel lebih besar
   - [ ] Perbandingan sebelum dan sesudah tidak bisa dihitung
   > Sebelum dan sesudah juga berbeda dalam musim, promosi, dan berita; pengacakan menghilangkan perbedaan itu secara rata-rata.
2. Apa arti p = 0,03?
   - [ ] Ada peluang 3% bahwa B lebih baik
   - [x] Jika B tidak membuat perbedaan, hasil setidaknya seekstrem ini akan terjadi sekitar 3% dari waktu
   - [ ] B 3% lebih baik daripada A
   > p-value dihitung dengan mengandaikan hipotesis nol benar.
3. Kamu memeriksa uji setiap pagi dan berhenti begitu p < 0,05. Apa masalahnya?
   - [ ] Tidak ada, kamu berhenti secepat mungkin
   - [x] Melihat berulang kali membuat hasil "signifikan" palsu jauh lebih mungkin dari 5%
   - [ ] p-value-nya menjadi terlalu kecil
   > Tetapkan ukuran sampel di awal dan lihat sekali, atau pakai metode yang dirancang untuk pengujian berurutan.
4. Uji dengan 5 juta pengguna menemukan kenaikan 0,02 poin yang signifikan. Apa kesimpulanmu?
   - [ ] Perubahannya penting karena signifikan
   - [x] Efeknya nyata tetapi sangat kecil; apakah itu penting adalah pertanyaan bisnis
   - [ ] Ujinya rusak
   > Dengan data cukup banyak, hampir setiap perbedaan signifikan. Nilai besar efeknya.
<!-- /quiz -->
