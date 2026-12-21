# lecreator — project guide for Claude Code

## What this project is
**lecreator** is Rucci's side-hustle: an Indonesian-language educational content channel that turns books into short, easy-to-understand videos (YouTube, YouTube Shorts, TikTok, Instagram Reels, Threads). Production is AI-assisted. Rucci is a backend software engineer with no background in editing, design, or social media, so explain creative/production concepts plainly; technical depth is fine.

- **Talk to Rucci in Bahasa Indonesia** unless he writes in English. All channel content (scripts, captions, titles) is in Bahasa Indonesia.
- Rucci is the editor-in-chief: he reads the books and makes final decisions. AI drafts, critiques honestly, and handles production.

## Environment
- **Primary machine: Windows laptop.** Shell: PowerShell (Git Bash if Git for Windows is installed). Run everything locally — do not suggest cloud servers.
- Repo root: `C:\le\lecreator` (also an **Obsidian vault**). Remote: `github.com/DRucci-88/lecreator` — **PUBLIC**.
- Book files (PDF, local only, never commit): `D:\lebooks\`
- Installed: FFmpeg (Chocolatey), Node.js (Remotion renders fine). Python 3.13 + `uv` (use a separate Python 3.11 env for TTS). GPU: RTX 3050 Laptop, 6 GB VRAM. Disk: use C:, D: is almost full.
- Secondary machine: Ubuntu 24.04 LTS laptop (useful for Linux/macOS-only tools).

## Repo map
| Path | Contents |
|---|---|
| `00-project-instructions.md` | **Channel rules** (Indonesian): identity, audience, tone, script structure, output formats, source/copyright rules. Source of truth for any content work. |
| `02-production-workflow.md` | Production pipeline: roles, tools, phases (manual → code), `storyboard.json` contract, episode folder layout. |
| `filosofi-teras/`, `bicara-itu-ada-seninya/` | One folder per book (see below). |
| `<book>/00-book-map.md` | Book map: chapter flow, recurring concepts, sensitive parts, global `[CEK]` list. |
| `<book>/01-series-plan.md` | Season plan: 10 pillar episodes, Shorts bank, challenge ideas. |
| `<book>/chapters/chapter-XX-ideas.md` | AI-generated per-chapter notes: summary, concepts, 9–12 video ideas, hooks, reflection questions, `[CEK]` items. Reading companion — **not** a quote source. |
| `<book>/my-notes/` | Rucci's own reading notes and reflection answers. **Highest priority** for examples and opinions. |
| `<book>/episode/NN-slug/` | Per-episode files (brief, script, storyboard, release, evaluation). |
| `<book>/source/ocr-text.txt` | OCR text of scanned books. Local only (gitignored). Search aid; verify numbers/spelling against the PDF. |
| `lab-video/` | Video-tool experiments (HyperFrames vs Remotion). See `lab-video/CLAUDE.md`. |
| `voices/` | Local TTS workspace: model research, test lines, reference voices, results. See `voices/README.md`. |
| `lecreator-notes.md` | Rucci's personal scratchpad. **Do not read or use** unless he asks explicitly. |

## Hard rules
1. **Copyright:** never reproduce book passages. Explain in our own words; at most one short direct quote (<15 words) per video, always with title + author. Never commit book text (`source/`, PDFs) — the repo is public.
2. **No fabrication:** never invent quotes, page numbers, statistics or names. Mark anything uncertain with `[CEK]`. Many OCR numbers and quote attributions in the chapter notes are already flagged.
3. **Don't overwrite Rucci's files** without asking; write a new version instead (e.g. `script-v2.md`).
4. **Secrets:** API keys only via environment variables typed by Rucci. Never write keys into files, logs or commits.
5. **Git:** don't commit or push unless asked. Never commit media (mp4/mp3/wav), except generated TTS test audio in `voices/results/` (Rucci's decision, Dec 2026), `node_modules`, model weights, or anything under `source/`.
6. **Blockers:** if a dependency must be installed or configured (system packages, accounts, GPU drivers, paid services), stop and tell Rucci what is needed and why before doing it.
7. **Naming:** file and folder names are English, lowercase kebab-case (`script.md`, `chapters/`, `results/`); content stays in Bahasa Indonesia. Exception: book folders keep the book title (`filosofi-teras/`).
8. Sensitive topics (mental health, death, grief): add "bukan pengganti bantuan profesional"; avoid victim-blaming framing (see each `00-book-map.md`).

## Content workflow (book → video)
1. Rucci reads; chapter notes already exist for both books (parallel per-chapter analysis + book map + season plan).
2. Brief → script (`script.md`, structure in `00-project-instructions.md`) → critique from a skeptical viewer → storyboard (`storyboard.md` + `storyboard.json`).
3. Assets (TTS voice, visuals) → render (HyperFrames or Remotion) → FFmpeg finishing → packaging (titles, description, Shorts, carousel, thread).
Visual style so far: flat motion graphics, cream `#F4EBDD`, sage `#4E7A5B`, terracotta `#B3502E`, ink `#2B2B2B`, font Plus Jakarta Sans, "teras" pillar motif, non-photorealistic (keeps YouTube's AI label low-key).

## Current status (Dec 2026)
- Both books analyzed. No episode produced yet; first planned pillar episodes: Filosofi Teras Ep 1 "Dikotomi Kendali", Bicara Itu Ada Seninya Ep 1 "Kenalan 30 Detik".
- Lab 01 "Tes Kendali" (60–65 s vertical quiz short): HyperFrames draft rendered (silent); Remotion version rendered on Windows (`remotion/out/lab01-remotion.mp4`, 65 s). Comparison table not filled yet; ElevenLabs narration not run yet.
- **Local TTS** (`voices/`, see `voices/README.md`): Kokoro-82M works for English (GPU, word timings). Audio8-TTS-Realistic-Air **chosen for Indonesian** (verdict 2026-12-22): cloned from Rucci's own reference (`voices/references/rucci-explainer.wav`) it sounds like him in natural Indonesian. Needs short blocks per scene, fp32 codec, de-breath — recipe and findings in `voices/audio8/GUIDE.md`. Clones of someone else's voice are named `ext-*` and stay out of git.
- **Next:** pick the de-breath strength by ear, then use the Audio8 narration in Lab 01 and finish the Lab 01 comparison.
