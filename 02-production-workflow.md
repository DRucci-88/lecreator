# Workflow Produksi — lecreator

> Peta pipeline produksi konten, dari buku sampai rilis multi-platform. Mermaid di file ini otomatis tampil sebagai diagram di Obsidian.
> Status tools: ✅ dipakai sekarang · 🧪 dievaluasi · ⏳ nanti (tahap otomasi)

---

## 1. Gambaran besar

```mermaid
flowchart LR
    subgraph A["1 · Riset"]
        A1["Baca buku"] --> A2["Catatan baca<br/>(Obsidian)"]
        A3["Analisis per bab<br/>(Claude + sub-agent)"] --> A2
    end

    subgraph B["2 · Redaksi"]
        B1["Pilih ide & brief"] --> B2["Naskah"]
        B2 --> B3["Review & revisi"]
        B3 --> B4["Storyboard"]
    end

    subgraph C["3 · Aset"]
        C1["Voice-over"]
        C2["Gambar / ilustrasi"]
        C3["Klip gerak<br/>(sesekali)"]
        C4["Musik & SFX"]
    end

    subgraph D["4 · Rakit"]
        D1["Editing / render"] --> D2["Subtitle"]
        D2 --> D3["Finishing audio<br/>& ekspor"]
    end

    subgraph E["5 · Rilis"]
        E1["Packaging<br/>judul · thumbnail · deskripsi"]
        E2["Turunan<br/>Shorts · carousel · thread"]
        E3["Upload &<br/>disclosure AI"]
        E4["Evaluasi metrik"]
    end

    A2 --> B1
    B4 --> C1 & C2 & C3
    C1 & C2 & C3 & C4 --> D1
    D3 --> E1 --> E3
    D3 --> E2 --> E3
    E3 --> E4
    E4 -. "masukan untuk episode berikutnya" .-> B1
```

**Prinsip:** tahap 1–2 adalah pekerjaan *pemimpin redaksi* (Anda + Claude), tahap 3–5 adalah *produksi* yang bisa makin diotomasi.

---

## 2. Peran, tugas, dan tools

| #   | Peran                   | Tugas                                                                    | Dikerjakan oleh                                          | Tools                                                               | Output (file)                         |
| --- | ----------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------- |
| 1   | **Pembaca / Riset**     | Membaca buku, menandai ide, menjawab pertanyaan refleksi                 | **Anda**                                                 | Buku/PDF, ✅ Obsidian                                                | `my-notes/chapter-XX.md`              |
| 2   | **Analis bab**          | Ringkasan, konsep kunci, bank ide per bab                                | Claude (sub-agent paralel)                               | ✅ Claude (chat + folder)                                            | `chapters/chapter-XX-ideas.md`                   |
| 3   | **Strategist / Editor** | Memilih ide, urutan seri, brief per episode                              | **Anda** + Claude                                        | ✅ Claude Project                                                    | `01-series-plan.md`, `brief.md`      |
| 4   | **Scriptwriter**        | Draf naskah sesuai struktur kanal                                        | Claude → Anda revisi                                     | ✅ Claude Project                                                    | `script.md`                           |
| 5   | **Kritikus / QA isi**   | Cek fakta, kutipan, hook, bagian yang membosankan                        | Claude (persona penonton skeptis) + **Anda** cek ke buku | ✅ Claude                                                            | catatan revisi                        |
| 6   | **Storyboard artist**   | Memecah naskah per adegan: narasi, visual, prompt, durasi                | Claude                                                   | ✅ Claude                                                            | `storyboard.md` → ⏳ `storyboard.json` |
| 7   | **Voice actor**         | Mengisi narasi per adegan                                                | AI TTS atau suara Anda                                   | 🧪 ElevenLabs · 🧪 Google AI Studio (Gemini TTS) · 🧪 MiniMax Audio | `audio/scene-XX.mp3`                  |
| 8   | **Illustrator**         | Gambar per adegan, gaya konsisten                                        | Image generator                                          | 🧪 Google AI Studio (Imagen/Gemini) · 🧪 Midjourney / ChatGPT image | `img/scene-XX.png`                    |
| 9   | **Motion / B-roll**     | 2–3 klip gerak per video (opsional)                                      | Video generator                                          | 🧪 Veo (Google AI Studio) · 🧪 MiniMax Hailuo · 🧪 Kling            | `clip/scene-XX.mp4`                   |
| 10  | **Sound designer**      | Musik latar, SFX transisi                                                | Library bebas royalti                                    | YouTube Audio Library, CapCut library                               | `music/`                              |
| 11  | **Video editor**        | Menyusun audio + visual + teks + transisi                                | Manual dulu → kode nanti                                 | ✅ CapCut (fase 1) · ⏳ **Remotion** (fase 2)                         | `final/ep-XX.mp4`                     |
| 12  | **Subtitler**           | Subtitle akurat, terbakar atau file `.srt`                               | Otomatis                                                 | CapCut auto-caption · ⏳ Whisper / ElevenLabs STT                    | `subs/ep-XX.srt`                      |
| 13  | **Finishing engineer**  | Normalisasi loudness, konversi rasio 16:9 ↔ 9:16, kompres, potong Shorts | Skrip                                                    | ⏳ **FFmpeg**                                                        | `final/*-short-XX.mp4`                |
| 14  | **Packaging**           | 5 opsi judul, thumbnail, deskripsi, tag                                  | Claude + Anda                                            | ✅ Claude · Canva / image AI                                         | `release.md`, `thumb.png`               |
| 15  | **Repurposer**          | Shorts, carousel, thread dari naskah yang sama                           | Claude + editor                                          | ✅ Claude · CapCut/Remotion · Canva                                  | `turunan/`                            |
| 16  | **Publisher**           | Upload, isi disclosure AI, jadwal rilis                                  | **Anda**                                                 | YouTube Studio, TikTok, IG, Threads                                 | —                                     |
| 17  | **Analis**              | Membaca retensi & komentar, masukan untuk episode berikutnya             | Anda + Claude                                            | YouTube Analytics                                                   | `evaluation.md`                         |


---

## 3. Dua fase produksi

### Fase 1 — Manual (5–10 episode pertama)
Tujuannya menemukan "rasa" kanal: gaya visual, suara, ritme. Belum perlu kode.

```mermaid
flowchart TD
    N["script.md<br/>(Claude Project)"] --> S["storyboard.md<br/>(tabel)"]
    S --> V["Generate suara per paragraf<br/>ElevenLabs / Gemini TTS"]
    S --> I["Generate gambar per adegan<br/>Imagen / Midjourney"]
    V --> CC["CapCut:<br/>susun, zoom/pan, auto-caption, musik"]
    I --> CC
    CC --> F["Ekspor 16:9 + potong 3 Shorts 9:16"]
    F --> R["Upload + disclosure AI"]
```

### Fase 2 — Pipeline kode (setelah format stabil)
Di sinilah latar engineer Anda terpakai. Storyboard menjadi **data (JSON)**, lalu semuanya dirakit oleh kode.

```mermaid
flowchart TD
    N["script.md"] -->|"Claude"| J["storyboard.json<br/>scene · narasi · prompt · durasi"]

    J -->|"script TTS<br/>ElevenLabs API"| AU["audio/scene-XX.mp3"]
    J -->|"script image<br/>Gemini/Imagen API"| IM["img/scene-XX.png"]
    J -->|"opsional<br/>Veo / Hailuo"| CL["clip/scene-XX.mp4"]

    AU -->|"durasi audio asli"| J2["storyboard.timed.json"]
    J2 --> RM["Remotion<br/>komposisi React: layout, teks, animasi, template kanal"]
    AU --> RM
    IM --> RM
    CL --> RM

    AU -->|"Whisper / STT"| SRT["subs/ep-XX.srt"]
    SRT --> RM

    RM -->|"render"| M["final/ep-XX-16x9.mp4"]
    RM -->|"render komposisi vertikal"| SH["final/ep-XX-short-XX-9x16.mp4"]

    M --> FF["FFmpeg<br/>loudnorm · kompres · thumbnail frame"]
    SH --> FF
    FF --> OUT["Siap upload"]
```

**Pembagian kerja di fase 2:**
- **Claude**: menulis naskah, `storyboard.json`, dan membantu menulis kode pipeline (bisa lewat Claude Code di repo `lecreator`).
- **ElevenLabs / Gemini TTS API**: satu file audio per adegan. Durasi audio menentukan durasi adegan.
- **Remotion**: "template kanal" dalam React, berisi intro, lower-third, gaya subtitle, transisi, dan layout 16:9 maupun 9:16. Satu template untuk semua episode, jadi tampilan selalu konsisten.
- **FFmpeg**: pekerjaan pasca-render seperti normalisasi loudness (target sekitar -14 LUFS untuk YouTube), kompresi, mengambil frame untuk thumbnail, dan konversi format.

---

## 4. Contoh `storyboard.json` (kontrak data fase 2)

```json
{
  "episode": "01-dichotomy-of-control",
  "style_prompt": "[prompt gaya dasar kanal]",
  "voice_id": "[id suara ElevenLabs]",
  "scenes": [
    {
      "id": "s01",
      "section": "hook",
      "narration": "Pernah nggak, kamu stres seharian gara-gara hal yang sebenarnya bukan urusanmu?",
      "visual": "Karakter maskot di tengah macet, awan pikiran berisi notifikasi",
      "image_prompt": "mascot stuck in traffic, thought bubbles full of phone notifications",
      "motion": "slow zoom in",
      "on_screen_text": "Bukan urusanmu?",
      "duration_hint_s": 5
    }
  ]
}
```

Format ini menghubungkan semua peran. Claude menulisnya, script TTS dan image membacanya, dan Remotion merendernya.

---

## 5. Struktur folder per episode

```
filosofi-teras/episode/01-dichotomy-of-control/
├── brief.md
├── script.md
├── storyboard.md          ← fase 1
├── storyboard.json        ← fase 2
├── audio/                 ← scene-01.mp3, ...
├── img/                   ← scene-01.png, ...
├── clip/                  ← opsional
├── subs/
├── final/                 ← video 16:9 + shorts 9:16
├── release.md               ← judul, deskripsi, tag, jadwal
└── evaluation.md            ← catatan setelah rilis
```

---

## 6. Urutan belajar tools yang disarankan
1. **CapCut + satu TTS + satu image generator**: cukup untuk menyelesaikan Ep 1 dan 2.
2. **FFmpeg**: paling cepat memberi manfaat (potong Shorts, normalisasi audio) dan mudah dipelajari engineer.
3. **API TTS + image**: script kecil (Node/Python) yang membaca `storyboard.json`.
4. **Remotion**: terakhir, setelah gaya visual kanal sudah final, karena template-nya mahal untuk diubah-ubah.

---

## 7. Status uji tools (Desember 2026)
- **HyperFrames**: draf Lab 01 sudah dirender (tanpa suara). Lihat `lab-video/01-control-test/`.
- **Remotion**: Lab 01 sudah dirender di laptop Windows (`remotion/out/lab01-remotion.mp4`, 65 detik).
- **Belum**: narasi ElevenLabs, musik/SFX, tabel perbandingan HyperFrames vs Remotion, eksperimen LLM TTS.
- Perintah dan render dijalankan lewat **Claude Code** di laptop Windows. Claude Project dipakai untuk diskusi konten.
