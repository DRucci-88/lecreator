# voices — local TTS (text-to-speech) workspace

Goal: replace ElevenLabs / Google AI Studio with **local** TTS models that run on this laptop,
for narrating lecreator videos. Indonesian first, English second. Two separate models is fine.

## Folder layout

| Path | What goes there | In git? |
|---|---|---|
| `README.md` | This file: layout and rules | yes |
| `00-background-knowledge.md` | Background knowledge: LLM/TTS basics, VRAM math, quantization, GGUF/ONNX/MLX, licenses, pitfalls | yes |
| `espeak-ng-build-guide.md` | Building eSpeak NG from source on Windows (learning exercise) | yes |
| `01-tts-model-research.md` | Model research: shortlist, licenses, what was ruled out | yes |
| `test-scripts/` | Fixed test lines (same text for every model, so the comparison is fair) | yes |
| `references/` | Reference voice clips for cloning (~10 s + exact transcript `.txt`) | audio **no**, transcripts yes |
| `references/ext-*`, `test-scripts/ext-*` | Someone else's voice/text, for benchmarks only (e.g. a model's demo page) | **no** |
| `results/<model>/<voice>/` | Generated audio + word timings from each model | yes (exception to the no-audio rule) |
| `results/<model>/ref-ext-*/` | Clones of an `ext-` voice | **no** |
| `evaluation.md` | Listening scores and notes per model | yes |
| `<model>/` (e.g. `kokoro/`) | One folder per model: `pyproject.toml`, `uv.lock`, run script, `GUIDE.md` | yes |
| `models/` | Downloaded model weights (set `HF_HOME` here) | **no** |
| `<model>/.venv/` | That model's own Python environment (one per model, avoids version conflicts) | **no** |

Folders are created when first needed.

## Rules
- **Nothing heavy in git.** The repo is public. Model weights, `.venv/`, and audio
  (`.wav`, `.mp3`, ...) are ignored by the root `.gitignore`. **Exception:** WAVs in `results/` are
  committed (Rucci's decision, Dec 2026), so listening comparisons live with the repo. They are
  public and stay in git history forever; keep runs short and don't commit cloned voices of
  other people.
- **Reference voices:** use Rucci's own voice or a voice with clear permission. Never clone a
  real person's voice without consent. Exception for **local benchmarks only**: a model's own demo
  reference may be used to check the setup, named `ext-*` so `.gitignore` keeps it and its clones out of
  the repo. Never use those on the channel.
- **Commercial use:** only models whose license allows it (Apache-2.0, MIT). Check the model
  card before adding a new model.
- **Disk:** keep everything on C:. D: is almost full.
- **Ask before installing** anything (Python packages, PyTorch, model downloads).

## Recording and editing a reference voice

A cloning model copies **everything** in the reference: voice, pace, tone, room echo, clicks, breaths. So the
clip must be clean, short and matched word for word by its transcript. The model also continues from where the
reference stops [CEK], so a noisy or long ending tends to leak into the start of every generated line.

**Target:** mono, 44.1 kHz WAV, 10–15 s, 0.2–0.3 s of quiet before the first word, 0.2–0.5 s after the last,
peak (`max_volume`) **-6 to -1 dB** (aim -3), average (`mean_volume`) about **-27 to -18 dB**.

### 1. Record
- Windows **Sound Recorder** (Start → "Sound Recorder"). On this laptop recordings land in
  `C:\Users\drucc\OneDrive\Documents\Sound Recordings\`.
- Quiet room with soft furnishings, window and fan off, **no GPU job running** (laptop fan). Mic ~15 cm away,
  don't touch the laptop/table. Speak in the tone and **pace** you want in the videos.
- Fluffed a word? Record again; don't edit words out.

### 2. Measure (run in the recordings folder)
```powershell
ffmpeg -i calm.wav -af volumedetect -f null -
ffmpeg -i calm.wav -af silencedetect=noise=-40dB:d=0.3 -f null -
```
- `volumedetect` → `max_volume` (loudest peak) and `mean_volume` (average).
- `silencedetect` lists the quiet stretches. **First `silence_end`** = where the first word starts.
  **Last `silence_start`** = where the last word ends.

### 3. Cut and level in one command
```powershell
ffmpeg -i calm.wav -ac 1 -ar 44100 -ss 0.7 -to 13.9 -af volume=7dB C:\le\lecreator\voices\references\rucci-calm.wav
```
| Option | Meaning | How to pick the value |
|---|---|---|
| `-ac 1 -ar 44100` | mono, 44.1 kHz | always |
| `-ss` | start point | first `silence_end` − 0.2 s (keep a small breath only if it's quiet) |
| `-to` | end point, in the **original** recording's time (because `-ss` comes after `-i`) | last `silence_start` + 0.3 s |
| `-af volume=XdB` | gain: raises peak **and** mean by X | X = -3 − `max_volume` (e.g. -9.8 → `7dB`). Never let the peak reach 0 dB (clipping) |

`-t` would be a *duration* from the start point instead of an end point; easy to cut a word by accident.
Keep clips ≤ 15 s. Gain can't fix a low mean on its own (the peak hits the ceiling first): next time record
closer to the mic. Don't use noise reduction, compression or other effects; the clone copies their artifacts.

### 4. Check the result
```powershell
ffmpeg -i ..\references\rucci-calm.wav -af volumedetect -f null -
```
Peak -6 to -1 dB, mean in range (it rises a few dB after trimming, since the silence is gone). Listen to the
first and last second: nothing cut off, no click.

### 5. Transcript
Same name, `.txt`, next to the WAV (`rucci-calm.wav` → `rucci-calm.txt`), with **exactly** what is said in the
trimmed clip, including changed words ("Kelihatannya **sih** sepele") and any "eh". A wrong transcript is the
#1 cause of bad clones.

### Current references (2026-12-21, Rucci's own voice)
| Clip | Tone | Length | Peak / mean | Quiet before / after |
|---|---|---|---|---|
| `rucci-warm` | intro, warm | 11.0 s | -3.2 / -24.6 dB | 0.25 / 0.25 s |
| `rucci-explainer` | explainer + question | 12.9 s | -3.2 / -24.9 dB | 0.20 / 0.20 s |
| `rucci-everyday` | everyday, a list | 13.5 s | -3.7 / -25.5 dB | 0.20 / 0.25 s |
| `rucci-calm` | calm, slower | 13.2 s | -2.8 / -26.7 dB | 0.15 / 0.20 s |
| `rucci-energic` | energetic hook | 11.0 s | -3.0 / -23.8 dB | 0.25 / 0.25 s |

The WAVs are gitignored (Rucci's voice stays off the public repo); the `.txt` transcripts are tracked.

## Known gap vs. ElevenLabs
Local models don't return word timestamps. The Remotion pipeline needs `words.json` for
captions, so after generating audio we run forced alignment (Whisper) to get the timings.
