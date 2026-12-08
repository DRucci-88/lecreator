# Lab 01 — Uji tools animasi dengan "Tes Kendali"

Folder eksperimen. **Bukan episode resmi.** Tujuannya mencoba alur pembuatan video dari storyboard sampai MP4, lalu menilai tools mana yang layak dipakai.

## Isi folder
| File / folder | Isi |
|---|---|
| `naskah.md` | Narasi ±130 kata |
| `storyboard.md` / `storyboard.json` | Storyboard untuk manusia / untuk tools |
| `hyperframes/` | **Proyek HyperFrames** (HTML + GSAP): 4 adegan + caption |
| `render/lab01-draft.mp4` | Draf render: 1080×1920, 30 fps, 65 detik, **tanpa suara** |

## Status
- [x] Uji 3: Animasi + render HyperFrames (draf, timing masih perkiraan)
- [ ] Uji 1: Narasi ElevenLabs
- [ ] Uji 2: Caption dari timestamp narasi
- [ ] Uji 4: Musik + finishing audio (FFmpeg)
- [x] Uji 5: Remotion. Sudah dirender di Windows (`remotion/out/lab01-remotion.mp4`, 65 detik). Tabel perbandingan di `remotion/README.md` belum diisi.

## Struktur proyek `hyperframes/`
```
index.html                 root: 4 adegan + caption + (nanti) audio narasi
compositions/
  hook.html                0–4 s   "10 DETIK" + pertanyaan
  kotak.html               4–51.5 s Epictetus, 5 kartu kuis, insight
  penutup.html             51.5–62 s pertanyaan kunci + 2 aturan
  endcard.html             62–65 s sumber + ajakan komentar
  captions.html            DIBUAT OTOMATIS dari subs/words.json
tools/
  tts-elevenlabs.mjs       narasi per adegan + waktu tiap kata
  apply-timing.mjs         menyesuaikan semua waktu animasi ke narasi asli
  build-captions.mjs       membuat captions.html dari subs/words.json
  estimate-words.mjs       waktu kata perkiraan (dipakai draf ini)
assets/fonts, assets/vendor  font Plus Jakarta Sans + GSAP lokal (render tanpa internet)
```
Kartu kuis memakai satu pola yang dipakai ulang (lihat array `T.quiz` di `kotak.html`). Semua waktu animasi ada di konstanta `const T = {...}` di bagian atas script tiap adegan.

## Langkah di Windows

**1. Pasang sekali**
```powershell
winget install OpenJS.NodeJS.LTS     # butuh Node 22.19+
winget install Gyan.FFmpeg
```
Buka terminal baru setelah instalasi, lalu cek `node -v` dan `ffmpeg -version`.

**2. Lihat dan edit di browser**
```powershell
cd C:\le\lecreator\lab-video\01-tes-kendali\hyperframes
npm run dev
```
Preview terbuka di browser dan bisa di-scrub per frame.

**3. Narasi ElevenLabs.** Ketik API key langsung di terminal. Jangan ditempel ke chat atau disimpan di file.
```powershell
$env:ELEVENLABS_API_KEY = "..."
$env:ELEVENLABS_VOICE_ID = "..."     # ID suara dari Voice Library ElevenLabs
node tools/tts-elevenlabs.mjs
node tools/apply-timing.mjs
node tools/build-captions.mjs
npm run check
npm run render -- --quality looks -o render/lab01-narasi.mp4
```
- `tts-elevenlabs.mjs` memecah narasi di tanda `(jeda)`, memberi diam 1 detik di tiap jeda, dan menyimpan waktu tiap kata.
- `apply-timing.mjs` menggeser semua momen animasi (kartu jatuh, kotak menyala, tumpukan, dll.) ke kata yang diucapkan. Contohnya, kartu jatuh tepat saat kata "Kanan".
- Kalau mau membandingkan suara, jalankan ulang langkah 3 dengan `ELEVENLABS_VOICE_ID` lain dan nama file output berbeda.

**4. Lewat Claude Code (alternatif).** Pasang plugin HyperFrames (`claude plugin install hyperframes@hyperframes`), buka folder `hyperframes`, lalu minta misalnya: *"Pakai /hyperframes: kartu kuis jatuhnya terlalu cepat, perlambat 30%"*.

**Telemetry HyperFrames:** CLI-nya mengirim statistik penggunaan secara default. Matikan dengan `npx hyperframes telemetry disable` kalau tidak mau.

## Catatan hasil uji
### Uji 3: HyperFrames (dikerjakan di cloud oleh Claude)
- Dari storyboard ke MP4: 1 sesi. `check` lolos (lint, runtime, layout, contrast) tanpa error.
- Render 65 detik ≈ 3 menit 10 detik (Chrome headless, software GPU).
- Yang membantu: `check` menangkap teks di luar zona aman TikTok, teks di bawah 28 px, dan caption yang bertumpuk. `snapshot` memudahkan mengecek frame sebelum render.
- Kekurangan: belum ada musik dan SFX. Mesin render butuh Chrome dan FFmpeg.

### Uji 1–2, 4–5
(isi setelah mencoba)
