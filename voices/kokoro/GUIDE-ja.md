# Kokoro-82M in Japanese (experiment)

Kokoro speaks Japanese with `--lang j`. Expect lower quality than English: the model card grades
the Japanese voices C+ to C- (English `af_heart` is A), because there was much less Japanese
training data. Treat this as a learning experiment, not channel audio.

## What changes compared with English

Kokoro doesn't read text directly. A **G2P** step (grapheme-to-phoneme: letters → sounds) turns text
into phonemes first. For English that's `misaki[en]` + eSpeak. Japanese is harder: kanji have
several readings, and words aren't separated by spaces. So Japanese G2P needs:

| Package | Job | Note |
|---|---|---|
| `fugashi` + `unidic` | Splits the sentence into words and finds each kanji reading (a "morphological analyzer" with a dictionary) | UniDic dictionary is a separate ~1 GB download |
| `pyopenjtalk` | Japanese pitch accent (which mora goes high/low) | **No Windows wheel**: uv compiles it from C/C++ source with CMake + MSVC, the same tools you used for eSpeak NG |
| `jaconv`, `mojimoji` | Convert between hiragana/katakana and full/half-width characters | small, prebuilt |

Kokoro uses `fugashi` + `unidic` (misaki calls it "cutlet" mode) by default.

## Step 1: Add the Japanese extra

In `pyproject.toml`, add to `dependencies`:
```toml
    "misaki[ja]",      # Japanese G2P: fugashi, unidic, pyopenjtalk, jaconv, mojimoji
```
Then:
```powershell
uv sync
```
Compiling `pyopenjtalk` takes a few minutes, and the terminal may look stuck. It finds Visual Studio
Build Tools by itself. If it fails, run `uv sync -v` and look for the first line with `error`.

## Step 2: Download the UniDic dictionary (~1 GB on disk, inside `.venv`)
```powershell
uv run python -m unidic download
```
It lives inside `.venv`, so deleting `.venv` deletes it too (re-run this step after recreating `.venv`).

## Step 3: Run
```powershell
uv run kokoro_tts.py ..\test-scripts\jp-01.txt --lang j --voice jf_alpha --show-phonemes --join
```
Japanese voices: `jf_alpha` (best graded), `jf_gongitsune`, `jf_tebukuro`, `jf_nezumi`, `jm_kumo`
(the only male voice; little training data). Output goes to `..\results\kokoro\<voice>\`.

`--show-phonemes` prints what the G2P produced. If a kanji is read wrongly, you'll see it there
before you even listen.

## Things to listen for
- Kanji readings: e.g. 二千年 (にせんねん), 渋滞 (じゅうたい), 日記 (にっき).
- Pitch accent: does it sound flat/robotic like eSpeak, or natural?
- Line 4: Latin text `Filosofi Teras` inside Japanese. Japanese G2P may skip or mangle it.
- Line 5: does the question rise at the end?

## License note
Some Japanese voices were trained on CC BY recordings (`jf_gongitsune`, `jf_nezumi`, `jf_tebukuro`,
`jm_kumo`; see the model's VOICES.md). If you ever publish audio from them, credit the source.

## Troubleshooting
| Problem | Fix |
|---|---|
| `You need to pip install misaki[ja]` | Step 1 not done, or `uv sync` failed |
| `pyopenjtalk` build error mentioning compiler/CMake | Check VS Build Tools "Desktop development with C++" is installed |
| fugashi/MeCab error about a missing dictionary or `mecabrc` | Step 2 not done |
| Some words silent or `❓` in phonemes | G2P didn't know the word; try writing it in kana |
