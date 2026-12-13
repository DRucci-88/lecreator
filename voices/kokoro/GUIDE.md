# Kokoro-82M: step-by-step guide

Kokoro-82M is a small (82 million parameters) English TTS model by hexgrad, Apache-2.0
(commercial use OK). It's the easiest local TTS to learn on: tiny, fast, and it runs
**even on CPU**. Limits: **no Indonesian**, and **no voice cloning** (preset voices only).

All commands below are for **PowerShell**, starting from the repo root `C:\le\lecreator`.

---

## Step 0: Where to look first (10 minutes, nothing to install)

1. **Model card:** https://huggingface.co/hexgrad/Kokoro-82M
   Read: license, supported languages, and the `VOICES.md` file (all voices with quality grades A–F).
2. **Code + install notes:** https://github.com/hexgrad/kokoro
   The README shows the `KPipeline` usage our script is based on.
3. **Try it in the browser:** search Hugging Face Spaces for "Kokoro" (e.g. hexgrad's official Kokoro-TTS Space).
   Type a sentence, switch voices. This tells you if you like the sound before installing anything.

Habit to keep: **model card → code README → browser demo → only then install.**

---

## Step 1: eSpeak NG (not needed for Kokoro)

Kokoro uses eSpeak NG as a fallback for words missing from its English dictionary. You do **not**
need to install it yourself: Kokoro's `misaki[en]` dependency pulls in `espeakng-loader`, a Python
package with its own eSpeak NG library and data inside `.venv`.

Building eSpeak NG from source is a separate learning exercise: see `../espeak-ng-build-guide.md`.

---

## Step 2: Create the Python environment

```powershell
cd C:\le\lecreator\voices\kokoro
uv sync
```

**What happens:**
- `uv` reads `pyproject.toml` (the dependency list) and `.python-version` (3.11).
- It downloads Python 3.11 just for this folder (your system Python 3.13 is untouched,
  and kokoro doesn't support 3.13).
- It creates `.venv\` here and installs `kokoro`, PyTorch (CPU build), transformers, etc.
  Roughly 1 GB. `.venv\` is gitignored.
- It writes `uv.lock`: the exact version of every package. That's the "pin versions" habit:
  the same lock reproduces the same setup later.

---

## Step 3: First run

```powershell
uv run kokoro_tts.py ..\test-scripts\en-01.txt
```

**What happens on the first run:**
- `uv run` runs the script inside `.venv` (no "activate" step needed).
- Kokoro downloads the model (`kokoro-v1_0.pth`, ~330 MB) and the `af_heart` voice file
  from Hugging Face into `voices\models\` (gitignored).
- misaki (Kokoro's text-to-phoneme library) downloads a small spaCy English model.
- Then it generates one WAV per line into `voices\results\kokoro\af_heart\`.

**Reading the output:**
```
torch 2.x | device=cpu | voice=af_heart | HF_HOME=...
pipeline ready in 4.2s
[01]   3.1s audio in  0.60s (RTF 0.19) words= 11 -> line01.wav
```
- `device=cpu`: running on the processor (fine for Kokoro).
- `RTF` (real-time factor): generation time ÷ audio length. Below 1.0 = faster than real time.
- `words=`: how many word timestamps Kokoro returned. If > 0, a `lineNN.words.json` is saved:
  this is the same kind of data our Remotion captions need (`words.json`).
  If it shows 0, we'll need Whisper alignment instead.

Warnings about `torch` / `nn` modules during loading are normal and harmless.

---

## Step 4: Listen and judge

Open `C:\le\lecreator\voices\results\kokoro\af_heart\` and play the files. For each line, note:
- Pronunciation (line 3: Epictetus, Marcus Aurelius; line 4: Manampiring, Filosofi Teras)
- Numbers (line 5: "65 seconds")
- Intonation: does the question in line 5 rise? Does "Hmm..." in line 6 sound natural?
- Line 7 is Indonesian on purpose: expect it to sound wrong. That's the proof this model is English-only.

---

## Step 5: Experiment

```powershell
# other voices (each downloads a tiny ~0.5 MB voice file the first time)
uv run kokoro_tts.py ..\test-scripts\en-01.txt --voice af_bella
uv run kokoro_tts.py ..\test-scripts\en-01.txt --voice am_michael

# British English: use a b* voice AND --lang b
uv run kokoro_tts.py ..\test-scripts\en-01.txt --voice bf_emma --lang b

# slower narration
uv run kokoro_tts.py ..\test-scripts\en-01.txt --voice af_heart --speed 0.9

# see the phonemes (sound symbols) Kokoro actually speaks
uv run kokoro_tts.py ..\test-scripts\en-01.txt --show-phonemes

# also join all lines into all.wav (0.6 s pause between lines; --join 1.0 for 1 s)
uv run kokoro_tts.py ..\test-scripts\en-01.txt --join
```

`--join` also writes `all.words.json`: every word's timing shifted to its place in `all.wav`, plus
which `line` it came from. That's the shape caption tools need. It joins only the lines of the
current run, so leftover `lineNN.wav` files from an older, longer script aren't included. The
manual FFmpeg way (concat demuxer) does the same thing for WAVs from any tool.

Voice ids: first letter = accent (`a` American, `b` British), second = gender (`f`/`m`).
Each voice run gets its own output folder, so you can compare side by side.

**Exercise:** edit `test-scripts\en-01.txt` (or make `en-02.txt`) with your own sentences.
If a word is mispronounced, try respelling it (e.g. "Epik-TEE-tus") and see what changes.

---

## Step 6 (optional, later): Run on the GPU

Kokoro is fast enough on CPU, so this is mainly to learn the CUDA setup used by bigger models.
On Windows, plain `pip`/`uv` installs the **CPU-only** PyTorch. To get the CUDA build, make two
changes in `pyproject.toml`, then run `uv sync` again (~2.5 GB download):

1. Add `"torch"` to `dependencies`. uv applies `[tool.uv.sources]` **only to direct dependencies**.
   torch normally arrives indirectly (kokoro → torch), so without this line uv silently ignores
   the CUDA index and keeps the CPU build.
2. Point uv at PyTorch's CUDA index. Pick the CUDA version that has a wheel for your torch version
   and Python (browse `https://download.pytorch.org/whl/<cuXXX>/torch/`). Checked 2026-12-14:
   torch 2.15.0 for Python 3.11 on Windows exists only as `cu132`; `cu128` stops at 2.11.
   Your driver must support that CUDA version: `nvidia-smi` shows the maximum (13.5 on this laptop).

```toml
dependencies = [
    "kokoro==0.9.4",
    "torch",           # listed directly so the CUDA source below applies
    # ...
]

[[tool.uv.index]]
name = "pytorch-cu132"
url = "https://download.pytorch.org/whl/cu132"
explicit = true    # only packages mapped below come from this index

[tool.uv.sources]
torch = [{ index = "pytorch-cu132" }]
```

Check it worked:
```powershell
uv run python -c "import torch; print(torch.cuda.is_available(), torch.cuda.get_device_name(0))"
```
`True NVIDIA GeForce RTX 3050 ...` means the GPU is used; the script then picks `device=cuda` automatically.

---

## Troubleshooting

| Problem | Likely cause | Fix |
|---|---|---|
| `uv sync` says no matching Python / kokoro | Python 3.13 picked | Keep `.python-version` at 3.11 |
| Error mentioning `en_core_web_sm` or `pip` | spaCy model download failed | Re-run; `pip` is in the dependencies for this. Check internet. |
| Some words silently missing | eSpeak fallback not loaded | Check `espeakng-loader` is in `.venv` (`uv pip list`) |
| `device=cpu` after Step 6 | CPU PyTorch still installed | `torch` missing from `dependencies`, or the index has no wheel for your torch/Python. Check `uv run python -c "import torch; print(torch.__version__)"`: it must end in `+cu132`, not `+cpu` |
| Download is slow or fails | Hugging Face connection | Re-run; finished files are cached in `voices\models\` |

## Files in this folder

| File | Purpose |
|---|---|
| `pyproject.toml` | Dependency list (like `package.json`) |
| `.python-version` | Tells `uv` to use Python 3.11 |
| `uv.lock` | Created by `uv sync`; exact pinned versions (commit it) |
| `kokoro_tts.py` | The test script |
| `.venv\` | Created by `uv sync`; the environment (gitignored) |
