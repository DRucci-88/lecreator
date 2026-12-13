# lab-video — video tool experiments

Each lab is a folder `NN-slug/` that renders the **same storyboard** with different tools so Rucci can compare them. Labs are experiments, not channel episodes. Record findings in the lab's `README.md` ("Catatan hasil uji" and the comparison table).

## Lab 01 — `01-control-test/`
Vertical quiz short (1080×1920, 30 fps, ~65 s) from Filosofi Teras ch. 4 (dikotomi kendali): hook → Epictetus → 5 quiz cards drop into "DI TANGANKU" / "BUKAN DI TANGANKU" boxes → insight → closing rules → end card.

| File | Role |
|---|---|
| `script.md` | Narration (~130 words). `(jeda)` = 1 s silent pause before each quiz answer. |
| `storyboard.md` / `storyboard.json` | Scenes s01–s10, visual system, animation notes. `storyboard.json` is the shared contract every tool reads. |
| `hyperframes/` | HTML + GSAP version (HeyGen HyperFrames). |
| `remotion/` | React version (Remotion 4.0.549). Rucci may have hand-edited `src/scenes/Box.tsx` — read before changing. |
| `render/` | Rendered outputs (gitignored). |

### Shared timing pipeline (both tools)
- `words.json`: every narration word with `scene`, `start`, `end` (video seconds). Defaults are **estimates**.
- `timing.json`: per-scene `start`, `duration`, and `parts` (narration split at `(jeda)`).
- `tools/tts-elevenlabs.mjs` (in each project) calls ElevenLabs `/with-timestamps` per part, joins parts with FFmpeg, writes `narasi.mp3` + real `words.json`/`timing.json`. Needs env `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, and FFmpeg on PATH.
- HyperFrames: after TTS run `node tools/apply-timing.mjs` (rewrites `const T = {...}` blocks + host times in `index.html`) then `node tools/build-captions.mjs`.
- Remotion: timing is derived at render time in `src/lib/timing.ts` from `src/data/*.json` — just re-render.
- Animation beats are anchored to words (e.g. a card drops on the word "Kanan"/"Kiri"). If the script changes, update the anchors in `apply-timing.mjs` / `timing.ts`.

### Commands (PowerShell)
```powershell
# HyperFrames
cd lab-video\01-control-test\hyperframes
npm run dev                      # preview/studio
npm run check                    # lint + runtime + layout + contrast
npm run render -- --quality looks -o render/lab01.mp4

# Remotion
cd lab-video\01-control-test\remotion
npm install; npm run typecheck
npm run dev                      # Remotion Studio
npm run render                   # out/lab01-remotion.mp4
npm run tts                      # ElevenLabs narration (env vars first)
```

### Gotchas
- Safe zone for 9:16 text: y 288–1248, x 120–888 (x ≤ 780 below y 840: TikTok action rail). Minimum text size 28 px. Decoration may go outside.
- HyperFrames: GSAP and fonts are vendored locally (`assets/`) so renders work offline; its CLI sends usage telemetry by default (`npx hyperframes telemetry disable` to opt out — Rucci's choice). Its own `CLAUDE.md`/`AGENTS.md` (HyperFrames skill docs) live in `hyperframes/`. Optional Claude Code plugin: `claude plugin install hyperframes@hyperframes`.
- Remotion downloads Chrome Headless Shell on first render. License: free for individuals/teams ≤3.
- No music/SFX yet. Draft renders are silent.

## Next: LLM TTS experiments (moved to `voices/`)
Goal: find a natural **Bahasa Indonesia** narration voice. Compare API services (e.g. ElevenLabs, Google Gemini TTS, MiniMax) and local/open models that actually support Indonesian.
- TTS work lives in `voices/` at the repo root, not in `lab-video/` (layout: `voices/README.md`, model shortlist: `voices/01-tts-model-research.md`). Use a fixed test script (reuse `01-control-test/script.md`).
- Evaluate: naturalness/intonation in Indonesian, handling of pauses, speed control, cost, license (commercial use!), local hardware needs (check GPU/VRAM with `nvidia-smi` first).
- Output must plug into the existing pipeline: an audio file per scene + word timestamps in `words.json` format. If a model gives no timestamps, use forced alignment (e.g. whisper.cpp / WhisperX) against the known script.
- Stop and ask before installing Python/CUDA stacks or downloading multi-GB models.
