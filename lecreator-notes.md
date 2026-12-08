

Voice Over:
elevenlabs
Goggle AI Studio

Minimax

FFmpeg
- [FFmpeg/FFmpeg: Mirror of https://git.ffmpeg.org/ffmpeg.git](https://github.com/FFmpeg/FFmpeg)
- [Chocolatey Software | FFmpeg 9.1.0](https://community.chocolatey.org/packages/ffmpeg)
- Collection of libraries and tools to process multimedia content such as audio, video, subtitles and related metadata
- Motong, gabung, volume suara

hyperframes
- [heygen-com/hyperframes: Open-source AI video editor: edit your own footage, or create and remake any video with Claude Code, Codex or the free Studio app. Write HTML, render MP4. By HeyGen.](https://github.com/heygen-com/hyperframes)
- Web based video (html, css, js) into animations MP4
- Describe video, footage, remake video, cut or add captions.

remotion
- [remotion-dev/remotion: 🎥 Make videos programmatically with React](https://github.com/remotion-dev/remotion)
- Motion Graphic
- Make videos agentically, interactively, programmatically
- Design system, Bacth rendering, Application

GSAP
- [greensock/GSAP: GSAP (GreenSock Animation Platform): high-performance JavaScript animation for anything JavaScript can touch. 100% free, including every plugin.](https://github.com/greensock/GSAP)
- Robust Javascript animations library for professional

ggml-org/whisper.cpp
- [ggml-org/whisper.cpp: Port of OpenAI's Whisper model in C/C++](https://github.com/ggml-org/whisper.cpp)
- Caption otomatis
- Automatic speech recognition (ASR) model
- high-performance C/C++ port

GSAP-skills
- [greensock/gsap-skills: Official AI skills for GSAP. These skills teach AI coding agents how to correctly use GSAP (GreenSock Animation Platform), including best practices, common animation patterns, and plugin usage.](https://github.com/greensock/gsap-skills)
- Official AI skills for [GSAP](https://gsap.com/) (GreenSock Animation Platform). 
- They teach agents correct GSAP usage: core API, timelines, ScrollTrigger, plugins, React/Vue/Svelte, vanilla JS and performance.

WyattBlue/auto-editor
- [WyattBlue/auto-editor: Effort free video editing!](https://github.com/WyattBlue/auto-editor)
- Potong jeda & nafas
- Video jadi padat, otomatis

yt-dlp/yt-dlp
- [yt-dlp/yt-dlp: A feature-rich command-line audio/video downloader](https://github.com/yt-dlp/yt-dlp)
- Download video referensi

Reanimate
- [NiazMorshed2007/reanimate: A Claude Code skill that reverse-engineers any animation frame by frame, then proves the copy moves the same.](https://github.com/NiazMorshed2007/reanimate)
- Skill claude untuk membongkar animasi lalu rebuild pake CSS, GSAP, three.js
- Pencocokan frame per frame sampai mirip dengan asli nya.

Aturan Skill:
1. Ukuran Video
2. Warna Brand
3. Font
4. Batas Caption
5. Gaya ngomong

contoh aturan skill:
- 1080x1920 - 30fps
- Obsidian - Akatsuki Red
- Caption Maks Y 1500

---

Daftar Anda sebenarnya terbagi menjadi tiga kelompok: **mesin render**, **pendukung**, dan **opsional untuk nanti**.

**Mesin render (pilih satu untuk mulai)**

- **HyperFrames**: menurut saya ini kandidat terkuat untuk mulai. Video ditulis sebagai komposisi HTML dengan atribut data untuk waktu dan track, lalu renderer mengambil tiap frame lewat headless Chrome dan meng-encode-nya dengan FFmpeg, jadi input yang sama selalu menghasilkan output yang sama. Cara ini cocok dengan latar Anda sebagai engineer. GSAP didukung sebagai salah satu opsi animasi, begitu juga audio lewat elemen `<audio>` dan caption kinetik. Sudah ada plugin Claude Code (`claude plugin install hyperframes@hyperframes`) dengan `/hyperframes` sebagai pintu masuk, dan lisensinya Apache 2.0. Satu catatan untuk Windows: aplikasi Studio tersedia untuk Windows, tetapi halaman repo tidak menyebut secara eksplisit bahwa CLI-nya jalan di Windows. Kalau CLI bermasalah di Windows, coba jalankan di laptop Ubuntu. [github.com](https://github.com/heygen-com/hyperframes)
- **Remotion**: lebih matang untuk template berbasis data dan batch render, tapi fungsinya **tumpang tindih** dengan HyperFrames. Jangan belajar dua-duanya sekaligus. Jadikan pembanding saja: render storyboard yang sama, lalu bandingkan hasilnya. Soal lisensi, Remotion gratis untuk individu dan perusahaan for-profit dengan maksimal 3 karyawan, jadi aman untuk side hustle Anda. [github.com](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md)

**Pendukung (hampir pasti dipakai)**

- **FFmpeg**: wajib. HyperFrames sendiri sudah membutuhkannya. Di luar itu, FFmpeg dipakai untuk normalisasi audio, mencampur musik dengan narasi, dan memotong Shorts.
- **GSAP**: bukan tools terpisah, melainkan library animasi yang dipakai _di dalam_ HyperFrames. Pilihan yang tepat.
- **gsap-skills**: berguna karena Claude Code akan menulis animasi GSAP yang lebih benar. Pasang bersama plugin HyperFrames.
- **whisper.cpp**: untuk narasi dengan suara AI, Anda mungkin tidak terlalu membutuhkannya, karena teks naskahnya sudah ada dan ElevenLabs bisa memberi timestamp per karakter. whisper.cpp jadi penting saat Anda merekam **suara sendiri** (misalnya seri _Bicara Itu Ada Seninya_). Untuk bahasa Indonesia, pakai model _medium_ atau _large_.

**Opsional, untuk nanti**

- **auto-editor**: hanya berguna untuk rekaman suara atau video manusia, karena tugasnya membuang jeda dan napas. Narasi TTS tidak punya jeda kosong, jadi alat ini belum perlu sekarang.
- **yt-dlp**: oke untuk menyimpan video referensi dan mempelajarinya secara pribadi. Jangan pernah memakai ulang footage hasil download di konten Anda.
- **Reanimate**: menarik untuk belajar "kenapa animasi ini terasa enak" (timing dan easing). Tapi butuh Bun, hanya untuk macOS atau Linux (Windows belum diuji), dan baru dites dengan Claude Code, jadi jalankan di laptop Ubuntu. Pakai untuk mempelajari teknik, bukan untuk mengkloning animasi khas orang lain. Penulisnya sendiri mengingatkan bahwa font, gambar, dan kode dari situs lain tetap milik pemiliknya. [github.com](https://github.com/NiazMorshed2007/reanimate)

---


Sambil menunggu, ini jawaban pertanyaan Anda: kalau chat seperti ini bisa menjalankan sub-agent, Project untuk apa?

Bedanya ada di fungsi, bukan kemampuan.

Chat yang tersambung ke folder (seperti ini) cocok untuk pekerjaan produksi berat. Saya bisa membaca PDF dan file Anda langsung, menjalankan banyak agen paralel, lalu menulis hasilnya ke folder Anda. Kekurangannya, setiap chat baru mulai dari nol. Saya tidak otomatis tahu gaya kanal, aturan naskah, atau format storyboard Anda, kecuali Anda menjelaskannya lagi atau menyuruh saya membaca 00-instruksi-project.md dulu.

Project cocok untuk pekerjaan kreatif harian yang berulang: brainstorming judul, merevisi naskah satu episode, minta kritik hook, membuat caption. Nilainya ada di konteks yang menempel. Instruksi kanal selalu aktif, file referensi selalu tersedia, dan memorinya terpisah dari urusan lain (kerjaan PG, kost, dan lain-lain), jadi tidak tercampur. Ini juga bisa diakses dari HP, misalnya saat Anda mendapat ide sambil membaca.

Jadi pembagian kerjanya kira-kira begini:

Chat + folder = "pabrik": analisis buku, batch produksi, mengolah file.
Project = "meja redaksi": diskusi dan revisi sehari-hari dengan SOP yang selalu aktif.

Satu kebiasaan yang bisa membuat keduanya tersambung: setiap kali "pabrik" menghasilkan file penting, seperti peta buku dan rencana seri yang sedang dibuat ini, upload file itu ke knowledge Project. Dengan begitu meja redaksi selalu punya bahan terbaru.

-------------------------------------------------

