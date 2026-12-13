# Storyboard — Tes 10 Detik: Ini Dalam Kendalimu atau Bukan?

Kanvas **1080×1920**, 30 fps. Kolom waktu di bawah adalah rencana awal ±60 detik. **Draf render memakai ±65 detik**, karena narasi ±130 kata ditambah jeda kuis butuh waktu lebih panjang (lihat `storyboard.json`). Durasi final mengikuti panjang audio TTS tiap adegan.

## Sistem visual (dipakai semua adegan)

| Elemen | Spesifikasi |
|---|---|
| Latar | Krem `#F4EBDD` + tekstur kertas tipis (noise 3–5%) |
| Kotak KIRI | **"DI TANGANKU"**, hijau sage `#6F9A7A`, sudut membulat 32px |
| Kotak KANAN | **"BUKAN DI TANGANKU"**, terakota `#C65D3B` |
| Teks utama | Arang `#2B2B2B`, font **Plus Jakarta Sans** ExtraBold (gratis, lisensi OFL) |
| Kartu kuis | Putih, bayangan lembut, ikon garis sederhana (set ikon Lucide, lisensi ISC) + label 2–5 kata |
| Motif merek | Pilar teras (3 kolom gaya Yunani yang disederhanakan) sebagai ornamen kecil |
| Zona aman | Jangan taruh teks penting di 20% bawah dan 140px kanan, karena tertutup UI TikTok/Shorts |
| Caption | Kata per kata, bagian tengah-atas (y ≈ 300–500), kata yang sedang diucapkan di-highlight terakota |
| Musik | Lo-fi pelan dari YouTube Audio Library, volume −20 dB di bawah narasi |
| SFX | *whoosh* saat kartu masuk, *thunk* saat kartu jatuh ke kotak, *tick* saat countdown |

## Adegan

| # | Waktu | Narasi | Visual | Animasi (GSAP) | Teks di layar |
|---|---|---|---|---|---|
| S01 | 0:00–0:04 | "Tes sepuluh detik. Ini dalam kendalimu… atau bukan?" | Layar krem kosong, teks besar di tengah | Kata "TES 10 DETIK" muncul per huruf (stagger 0.03s), lalu "?" besar berdenyut (scale 1→1.15→1) | **TES 10 DETIK** · Ini dalam kendalimu… atau bukan? |
| S02 | 0:04–0:12 | "Hampir dua ribu tahun lalu, Epictetus… Kiri: yang tergantung pada kita. Kanan: yang bukan." | Ornamen pilar teras + nama "Epictetus" bergaya prasasti, lalu dua kotak naik dari bawah | Pilar fade + naik (y 60→0, 0.6s). Pada kata "dua kotak", kotak kiri dan kanan slide-up (back.out). Label kotak menyala bergantian sesuai narasi "kiri" dan "kanan" | Epictetus · ±50–135 M · **DI TANGANKU** / **BUKAN DI TANGANKU** |
| S03 | 0:12–0:18 | "Chat kamu dibaca, tapi nggak dibalas. (jeda) Kanan. Balasan dia, urusan dia." | Kartu: ikon gelembung chat + centang dua | Kartu masuk dari atas (whoosh), mengambang. Saat jeda: cincin countdown 1 detik. Lalu kartu melengkung jatuh ke kotak kanan (motionPath/arc, thunk) dan kotak bergoyang kecil | 💬 *Dibaca, nggak dibalas* |
| S04 | 0:18–0:23 | "Jam berapa kamu berangkat. (jeda) Kiri." | Kartu: ikon jam | Sama seperti S03, tapi jatuh ke kotak kiri. Kotak kiri berkedip hijau | ⏰ *Jam berangkatmu* |
| S05 | 0:23–0:28 | "Macet di jalan. (jeda) Kanan." | Kartu: ikon mobil/lampu lalu lintas | Ke kotak kanan | 🚗 *Macet di jalan* |
| S06 | 0:28–0:33 | "Seberapa siap kamu sebelum presentasi. (jeda) Kiri." | Kartu: ikon papan presentasi | Ke kotak kiri | 📊 *Persiapan presentasimu* |
| S07 | 0:33–0:42 | "Pendapat orang tentang kamu. (jeda) Kanan. Dan yang ini paling sering bikin capek." | Kartu lebih besar: ikon banyak gelembung bicara | Ke kotak kanan dengan jatuh lebih berat. Kotak kanan "penyok" sedikit (squash), lalu muncul 3–4 gelembung kecil "katanya…" yang terus keluar dari kotak | 🗨️ *Pendapat orang tentangmu* |
| S08 | 0:42–0:52 | "Coba lihat. Yang bikin kita overthinking hampir semuanya numpuk di kotak kanan. Padahal tenaga kita cuma benar-benar kepakai di kotak kiri." | Zoom-out: kotak kanan penuh dan meluap, kotak kiri rapi. Lalu ikon baterai/tenaga | Kamera zoom-out (scale 1.1→1). Pada "numpuk", kartu-kartu tambahan berjatuhan ke kanan (stagger cepat). Pada "kotak kiri", kotak kanan meredup (opacity 0.35) dan kotak kiri bercahaya + ikon baterai terisi | Tenagamu kepakai **di sini** → (panah ke kiri) |
| S09 | 0:52–0:57.5 | "Jadi, tiap kali cemas, tanya satu hal: ini di tanganku, atau bukan? Kalau bukan, lepaskan hasilnya. Kalau iya, kerjakan sebaik mungkin." | Kotak memudar. Pertanyaan besar di tengah, lalu dua baris aturan | Pertanyaan muncul kata per kata. Dua baris aturan slide masuk dari kiri (hijau) dan kanan (terakota) | **Ini di tanganku, atau bukan?** · Bukan → lepaskan hasilnya · Iya → kerjakan sebaik mungkin |
| S10 | 0:57.5–1:00 | (tanpa narasi, musik naik sebentar) | End card: ornamen pilar + sumber + ajakan komentar | Fade-in sederhana. Logo/nama kanal di atas | Dikotomi kendali, dari *Filosofi Teras*, Henry Manampiring · **Kiri atau kanan? Tulis di komentar** |

## Catatan untuk uji tools
- **Tidak butuh image generator sama sekali.** Semua visual berupa bentuk, ikon, dan teks, jadi seluruh adegan bisa dibangun dengan HTML/CSS/GSAP. Ini membuat hasil uji fokus ke alur animasi, bukan kualitas gambar AI.
- Pola S03–S07 identik (kartu masuk → countdown → jatuh ke kotak). Buat sebagai **satu komponen yang dipakai ulang** dengan parameter `label`, `icon`, `target`. Ini sekaligus menguji seberapa mudah tools mendukung template.
- Cincin countdown dan teks caption bagus untuk menguji presisi sinkronisasi audio ↔ animasi.
