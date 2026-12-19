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

## Known gap vs. ElevenLabs
Local models don't return word timestamps. The Remotion pipeline needs `words.json` for
captions, so after generating audio we run forced alignment (Whisper) to get the timings.
