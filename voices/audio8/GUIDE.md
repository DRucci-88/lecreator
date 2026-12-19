# Audio8-TTS-Realistic-Air: Indonesian TTS (learning guide)

Model: [`Edge0/Audio8-TTS-Realistic-Air`](https://huggingface.co/Edge0/Audio8-TTS-Realistic-Air), 0.6B, Apache-2.0
(commercial use OK). Checked 2026-12-14 at commit `6bf7a980`.

## How it differs from Kokoro

| | Kokoro-82M | Audio8 Realistic Air |
|---|---|---|
| Size | 82M | 601M + a separate audio codec |
| Languages | English (+ a few) | 23, **including Indonesian** and English |
| Voice | Fixed preset voices | **Zero-shot cloning**: copies a voice from a short clip + its transcript. Without a clip, it invents a voice. |
| How it speaks | Text → phonemes (G2P) → audio | Text → **audio tokens**, like an LLM writing words → a **codec** turns tokens into sound. No phoneme step, no eSpeak. |
| Same input twice | Same audio | **Different audio** (random sampling). Fix it with `--seed`. |
| Output | 24 kHz | 44.1 kHz (CD quality) |
| Word timings | Yes | **No**. Captions will need Whisper alignment later. |
| Download | ~330 MB | ~2.6 GB (1.2 GB model + 1.35 GB codec + tokenizer) |

New terms:
- **Zero-shot cloning:** no training on your voice. The model hears ~10 s of you plus the exact transcript, then
  continues "in that voice". "Zero-shot" = zero training examples.
- **Codec:** a small neural network that compresses audio into tokens and back. The LLM part only writes tokens;
  the codec turns them into a waveform. ~21.5 tokens per second of audio.
- **DualAR:** two transformers. The "slow" one decides what comes next (one token per audio frame), the
  "fast" one fills in the acoustic detail (10 codebooks) for that frame.
- **Sampling (`temperature`, `top_p`, `top_k`):** at each step the model picks among likely tokens at random.
  Lower temperature = steadier and flatter; higher = livelier but more mistakes. `seed` fixes the randomness.
- **bf16:** 16-bit numbers. Half the VRAM of 32-bit and fast on your RTX 3050 (Ampere supports it).
- **`trust_remote_code=True`:** the model's Python code (`modeling_arktts.py` etc.) comes from the Hugging Face
  repo and runs on your laptop. The script pins `REVISION` to one commit so you always run the code that was
  reviewed. Review done 2026-12-14: no network calls, no shell commands; the codec checkpoint `codec.pth`
  is a pickle file but is loaded with `weights_only=True` (data only, can't run code).

The model card's own benchmark shows **Indonesian is weaker than English** (CV3 word error rate 13.7% vs 2.9%;
another test set gives 2.1%). So: judge by ear, and expect to regenerate some lines.

---

## Step 0: Listen before installing

- Demo page: https://edge0-ai.github.io/Audio8_TTS/realistic-0.6b/
- Playground (runs in the browser on Hugging Face's GPUs, queue permitting):
  https://huggingface.co/spaces/Edge0/Audio8-TTS-Realistic-Air. Paste a line from `../test-scripts/id-01.txt`.

If Indonesian sounds bad there, it will sound bad here too, and you've saved a 2.6 GB download.

## Step 1: Create the environment

```powershell
cd C:\le\lecreator\voices\audio8
uv sync
```
Same CUDA PyTorch as Kokoro (`torch 2.15.0+cu132`; pinned `<2.16` because 2.16 removed `torch.jit.script`, which the model codec uses). uv keeps a **cache** of every package it downloaded,
so torch comes from the cache this time instead of another 2.5 GB download. New: `transformers` 4.57.x
(Kokoro uses 5.x, which Audio8 doesn't support; this is why each model gets its own `.venv`).

## Step 2: First run, no reference voice (~2.6 GB download)

```powershell
uv run audio8_tts.py ..\test-scripts\id-01.txt --join
```
- First run downloads the model into `voices\models\` (gitignored), then generates 14 lines.
- Output: `voices\results\audio8\noref-seed42\` with `line01.wav`… , `all.wav`, and `run.json` (the exact
  settings, so you can reproduce a result).
- Each line prints its duration, generation time, RTF and **peak VRAM**. Expect it to be slower than
  Kokoro (7× bigger model, 44.1 kHz audio).

Without a reference, the model invents a voice, and **it may change from line to line**. Try a few seeds:
```powershell
uv run audio8_tts.py ..\test-scripts\id-01.txt --seed 7 --join
uv run audio8_tts.py ..\test-scripts\id-01.txt --seed 123 --join
```

## Step 3: Make a reference voice

For one consistent voice you need a reference clip. Two options:

**A. Your own voice (best for the channel, no permission issues)**
1. Record ~8–15 s with the Windows **Sound Recorder** app. Quiet room, phone/laptop mic is OK, no music,
   speak in the tone you want for narration (calm, friendly explainer). Example text:
   "Halo, aku Rucci. Di kanal ini aku jelasin isi buku dengan bahasa yang gampang, satu ide dalam satu video."
2. Convert to what the model wants: mono, 44.1 kHz WAV, trimmed:
   ```powershell
   mkdir ..\references
   ffmpeg -i "$env:USERPROFILE\Documents\Sound Recordings\Recording.m4a" -ac 1 -ar 44100 -t 15 ..\references\rucci-01.wav
   ```
   `-ac 1` = mono, `-ar 44100` = 44.1 kHz, `-t 15` = keep at most 15 s. (Check your actual recording path.)
3. Write the **exact** words you said, including "eh"/"hmm" if you said them, into `..\references\rucci-01.txt`.
   A wrong transcript is the #1 cause of bad clones.

**B. A generated voice you liked in Step 2**
Pick the best `lineNN.wav` (clear, 5–15 s; line 02 or 14 are long enough), copy it to
`..\references\audio8-seed7.wav` and copy that line's text into `..\references\audio8-seed7.txt`.
Cloning it makes every line sound like that same speaker.

`references\*.wav` is gitignored (your voice stays off the public repo); the `.txt` transcripts are tracked.

## Step 4: Clone

```powershell
uv run audio8_tts.py ..\test-scripts\id-01.txt --ref ..\references\rucci-01.wav --join
```
Output goes to `voices\results\audio8\ref-rucci-01\`. If the clip isn't mono 44.1 kHz, the script stops and
prints the FFmpeg command to fix it.

## Step 5: Experiments

```powershell
# pronunciation traps: numbers, dates, names, English loanwords, abbreviations, a question, an English line
uv run audio8_tts.py ..\test-scripts\id-02.txt --ref ..\references\rucci-01.wav

# a bad line? regenerate only that one with another seed (other lines stay as they are)
uv run audio8_tts.py ..\test-scripts\id-01.txt --ref ..\references\rucci-01.wav --only 4 --seed 9

# steadier vs livelier
uv run audio8_tts.py ..\test-scripts\id-01.txt --ref ..\references\rucci-01.wav --temperature 0.5 --name ref-rucci-t05
uv run audio8_tts.py ..\test-scripts\id-01.txt --ref ..\references\rucci-01.wav --temperature 0.9 --name ref-rucci-t09
```

If numbers or abbreviations come out wrong, that's normal for TTS: the fix is usually **writing them the
way they're spoken** in the script ("lima belas ribu rupiah", "ka-te-pe").

## Step 6: Judge it

For each line, note (later in `voices/evaluation.md`):
1. Does it sound like natural Indonesian (not Malay, not a foreign accent)?
2. Intonation: does the question in line 01 rise? Do the short answers ("Kanan.", "Kiri.") sound decisive?
3. Mistakes: skipped words, repeated words, cut-off endings, mumbling.
4. Voice: same speaker on every line? Similar to the reference?
5. Speed: RTF and peak VRAM from the printout.

Compare `all.wav` with Kokoro's English and, if you have it, the ElevenLabs version of Lab 01.

---

## Troubleshooting

| Problem | Likely cause | Fix |
|---|---|---|
| `torchaudio is required to resample` | Reference isn't 44.1 kHz | Convert with FFmpeg (Step 3) |
| Asks "Do you wish to run the custom code?" | `trust_remote_code` | Shouldn't happen (the script passes it); answer only after reading this guide's note |
| `CUDA out of memory` | Other GPU apps open, or a very long line | Close browser/games; split long lines |
| Line ends early, repeats, or babbles | Sampling went wrong | `--only N --seed <other>`; lower `--temperature`; shorten the line |
| Warning `hit --max-new-tokens` | Line longer than ~47 s | Split the line |
| Clone doesn't sound like the reference | Noisy clip or wrong transcript | Re-record in a quieter place; fix the `.txt` word for word |
| transformers errors after an upgrade | transformers 5.x installed | Keep `transformers<5` (pyproject) |
| `torch.jit has no attribute script` | torch 2.16+ installed | Keep `torch<2.16` (pyproject), then `uv sync` |

## Files

| File | Purpose |
|---|---|
| `pyproject.toml`, `.python-version`, `uv.lock` | Environment (commit `uv.lock` after `uv sync`) |
| `audio8_tts.py` | Test script (`--ref`, `--seed`, `--only`, `--join`, `--temperature`) |
| `..\test-scripts\id-01.txt` | Lab 01 narration, split at each `(jeda)` |
| `..\test-scripts\id-02.txt` | Pronunciation traps |
| `..\references\` | Reference clips (WAV not in git) + transcripts |
| `..\results\audio8\<name>\` | Output WAVs + `run.json` |
