# Lab 01 — versi Remotion

Pembanding untuk versi HyperFrames (`../hyperframes`). Isi, layout, dan warna sama: 1080×1920, 30 fps, ±65 detik. Bedanya ada di cara membuatnya: **React + `interpolate`/`spring`** (Remotion), bukan HTML + GSAP.

## Jalankan di Windows (PowerShell)
```powershell
cd C:\le\lecreator\lab-video\01-tes-kendali\remotion
node -v                 # butuh Node 18+; kalau belum ada: choco install nodejs-lts (PowerShell sebagai Administrator)
npm install             # sekali saja, ±1–2 menit
npm run typecheck       # cek TypeScript; harus tanpa error
npm run dev             # Remotion Studio di browser (http://localhost:3000)
npm run render          # → out\lab01-remotion.mp4
```
Render pertama otomatis mengunduh **Chrome Headless Shell** (±100 MB) milik Remotion, jadi butuh internet. Setelah itu tidak lagi.

Kalau ada error, salin pesan error-nya (atau screenshot) ke chat.

## Narasi ElevenLabs (opsional)
```powershell
$env:ELEVENLABS_API_KEY = "..."      # ketik langsung di terminal, jangan ditempel ke chat
$env:ELEVENLABS_VOICE_ID = "..."
npm run tts                          # butuh FFmpeg (sudah terpasang via choco)
npm run render
```
`npm run tts` menimpa `src/data/timing.json` dan `src/data/words.json` dengan waktu narasi asli, lalu mengaktifkan audio. Di Remotion, **semua waktu animasi dihitung ulang otomatis saat render** (`src/lib/timing.ts`). Tidak perlu langkah `apply-timing` seperti di HyperFrames.

## Struktur
```
src/
  index.ts, Root.tsx        daftar komposisi "TesKendali"
  TesKendali.tsx            susunan adegan (Sequence) + caption + audio
  lib/timing.ts             semua waktu animasi, diturunkan dari data/timing.json + data/words.json
  lib/anim.ts               helper tw() / spring / blur (padanan ease GSAP)
  lib/theme.ts              warna + font lokal
  scenes/                   Background, Hook, Kotak (kuis), Penutup, EndCard, Captions
  data/                     timing.json, words.json (default = perkiraan)
public/fonts                Plus Jakarta Sans
tools/tts-elevenlabs.mjs    narasi per adegan + waktu kata
```
Isi 5 kartu kuis ada di objek `QUIZ` di `src/scenes/Kotak.tsx`. Ubah teks atau ikon di sana.

## Catatan perbandingan (isi setelah mencoba)
| Aspek | HyperFrames | Remotion |
|---|---|---|
| Bahasa | HTML + CSS + GSAP | React (TSX) |
| Atur waktu | konstanta `T` ditulis ke HTML lewat `apply-timing.mjs` | dihitung dari JSON saat render |
| Preview | `npm run dev` | `npm run dev` (Studio + timeline Sequence) |
| Lama render 65 s | ±3 menit (diukur di cloud) | ? |
| Mudah direvisi | ? | ? |
| Lisensi | Apache 2.0 | gratis untuk individu & tim ≤3 orang |
