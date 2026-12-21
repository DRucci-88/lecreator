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

## Verdict (2026-12-22): usable for Indonesian narration

Cloned from Rucci's own Indonesian reference (`rucci-explainer`), the full id-01 in 7 blocks with de-breath
sounds like Rucci speaking natural Indonesian (Rucci's judgement). The foreign accent only came from no
reference or a foreign reference. Breaths after the default de-breath: fine on speakers, still faint on
earphones, so the recipe uses the stronger earphone setting (Step 4b; confirm by ear). Production recipe:

```powershell
uv run audio8_tts.py <scene-blocks>.txt --ref ..\references\rucci-explainer.wav --merge --debreath 20 --debreath-below 8 --join 0.4
```
- One block per scene, ≤ ~15 s; blank line between blocks.
- Pace: `explainer` gives 68.2 s of speech for the Lab 01 narration (target 60–65 s). Faster: `rucci-warm`,
  shorter `--join`, or `ffmpeg -af atempo=1.05` (5% faster, same pitch).
- Generating takes ~2.7–3.5× real time (~3–4 min per minute of narration).

## What we found so far (2026-12-19/22, RTX 3050 6 GB)

| Finding | Detail | What to do |
|---|---|---|
| **Own Indonesian reference works** | 5 references × 3 blocks, then the full id-01 with `explainer`: Rucci's voice, natural Indonesian, every block complete. | Use `rucci-explainer` (or `warm` for a faster pace). |
| **Long Indonesian text stops early** | Given a whole script, it says 1–2 sentences, then ends by itself (end-of-speech, not a cut-off). Whole id-01: 9 s (no ref), 3.4–4.0 s (demo22 ref, 2 seeds). English is fine: whole en-01 = 47.8 s. | Indonesian: `--merge` with **short blocks** (≤ ~15 s, 1–4 short sentences). Step 2b. |
| **Codec in bf16 sounds grainy/metallic** | The model's own `decode_audio()` always runs the codec in bf16 on GPU. Same tokens decoded in bf16 vs fp32 differ by noise only 39 dB below the voice. | The script decodes in fp32 (default). Older results are bf16: their `run.json` has no `codec_dtype`. |
| **No reference = foreign accent, flat rhythm** | Without `--ref` it invents a random speaker, often not Indonesian. | Always clone a voice (Steps 3–4). |
| **Clone copies the style, not just the voice** | With the slow, dramatic demo22 reference, id-01 took 83.7 s vs ~60 s without a reference. | Record the reference in the exact tone and pace you want for narration. |
| **Breath at almost every comma/period** | Comes from the model (every voice), not the reference. | `--debreath` / `debreath.py` (Step 4b). |
| **Line by line sounds choppy** | Each line is a separate generation: pitch/energy reset, every line ends "final", gaps are digital silence. | `--merge` blocks (quiz Q&A lines together). |
| **Slow** | RTF 2–3.4: a 60 s narration takes ~2–3.5 min. Kokoro is near-instant. | Fine for batch work; not for quick iterations. |
| **VRAM** | 2.5–4.2 GB for short parts; a 48 s merged English part peaked at **7.7 GB** (over 6 GB: the driver spills into RAM). | Keep parts ≤ ~40 s. |
| **Setup matches the official demo** | demo22 reference + its text: our 14.49 s vs the demo's 14.35 s. | — |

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

### Step 2b: Whole text in one go (`--merge`)

Line by line, each line is a **separate generation**: the model starts fresh every time, so the voice, energy
and pitch reset, every line ends on a "final" falling tone, and `--join` glues them with digital silence.
That's the "mute button" feel. With `--merge` the whole block is one text, and the punctuation does the pacing:
```powershell
uv run audio8_tts.py ..\test-scripts\en-01.txt --merge --name noref-seed42-en
```
- Output: `noref-seed42-en\part01.wav` (one file per block; a **blank line** in the text file starts a new block).
- Shape pauses with punctuation: `.` short stop, `…` hesitation, `?` rising question, `,` breath; a new
  paragraph = new part.
- **Indonesian: short blocks only.** Long Indonesian blocks fail, long English blocks work (tested
  2026-12-19/20). The model gets the whole text but emits end-of-speech after 1–2 Indonesian sentences:
  - whole id-01: stopped at 9 s (no ref) and 3.4–4.0 s (demo22 ref, seeds 42 and 7, also with `...` instead of `…`)
  - id-01 without line 1: stopped at 19.8 s of ~76 s
  - whole en-01 (7 sentences, demo22 ref): ran to the end, 47.8 s

  Likely the model saw mostly short Indonesian clips in training [CEK]; its own default `max_new_tokens` is
  512 (~24 s). `..\test-scripts\id-01-blocks.txt` groups id-01 into 7 blocks of ~5–16 s (the quiz Q&A lines
  go together, which is where the gaps hurt most). All 7 blocks finished, with and without a reference:
  ```powershell
  uv run audio8_tts.py ..\test-scripts\id-01-blocks.txt --merge --join 0.4 --name noref-seed42-blocks
  ```
  Check each block's duration against the line-by-line run: much shorter = it stopped early.
- **Hard ceiling:** the model handles at most **2048 tokens = prompt + audio** (~95 s minus the prompt;
  `max_seq_len` in `config.json`, enforced in `generate()` in `modeling_arktts.py`). A reference voice uses ~22
  tokens per second of clip plus its transcript. If a part runs out, it prints `no end-of-speech: probably cut off`.
- **VRAM:** a 48 s part peaked at 7.7 GB on the 6 GB card (Windows spills the rest into RAM, slower). Keep parts ≤ ~40 s.
- Trade-off: one bad word means regenerating the whole part (with another `--seed`), and long generations can
  drift more. For video work, parts of ~20–40 s (one scene each) are the sweet spot; the editor timeline then
  places each part.

## Step 3: Make a reference voice

For one consistent voice you need a reference clip. Two options:

**A. Your own voice (best for the channel, no permission issues)**
Full procedure (record, measure, cut, level, check, transcript): **"Recording and editing a reference voice"
in `voices/README.md`**. Done 2026-12-21: five clips in different tones, `rucci-warm`, `rucci-explainer`,
`rucci-everyday`, `rucci-calm`, `rucci-energic` (`.wav` + `.txt` in `..\references\`).

**B. A generated voice you liked in Step 2**
Pick the best `lineNN.wav` (clear, 5–15 s; line 02 or 14 are long enough), copy it to
`..\references\audio8-seed7.wav` and copy that line's text into `..\references\audio8-seed7.txt`.
Cloning it makes every line sound like that same speaker.

`references\*.wav` is gitignored (your voice stays off the public repo); the `.txt` transcripts are tracked.

**C. Benchmark only: the official demo's reference (`ext-` = someone else's voice)**
To check that your setup matches the authors', use a reference from the
[demo page](https://edge0-ai.github.io/Audio8_TTS/realistic-0.6b/) and compare with their output. Done with
Example 22 (2026-12-20): `references\ext-demo22.wav` (18.1 s, already mono 44.1 kHz) + `ext-demo22.txt`, their
output `ext-demo22-official-output.wav`, target text `..\test-scripts\ext-en-demo22.txt`. The voice belongs to
someone else (it sounds like a game character's voice actor [CEK]), so **everything named `ext-*`, and every
result folder `ref-ext-*`, is gitignored** and must never be used on the channel.
```powershell
uv run audio8_tts.py ..\test-scripts\ext-en-demo22.txt --ref ..\references\ext-demo22.wav --name ref-ext-demo22
```

## Step 4: Clone

Indonesian must go in short blocks (Step 2b). First a quick pass with every reference on three blocks
(2 = long explanation, 4 = quiz Q&A, 7 = closing), then the full file with the best one:
```powershell
foreach ($r in "warm","explainer","everyday","calm","energic") {
  uv run audio8_tts.py ..\test-scripts\id-01-blocks.txt --ref ..\references\rucci-$r.wav --merge --only 2,4,7
}
uv run audio8_tts.py ..\test-scripts\id-01-blocks.txt --ref ..\references\rucci-calm.wav --merge --join 0.4
```
Output goes to `voices\results\audio8\ref-rucci-<tone>-merged\` (`--merge` adds `-merged`). If a clip isn't mono 44.1 kHz, the script stops and
prints the FFmpeg command to fix it. Listen for: Indonesian accent (the main question), pace, and whether
each block is complete.

### Step 4b: Too many breaths? De-breath

Tested 2026-12-21: the breaths come from the **model**, not from the reference (Rucci's clips have near-silent
pauses at about -80 dB). Every voice, including demo22 and no reference, gets a breath-like sound every 1.5–2.5 s,
roughly at each comma and period. Fewest with `explainer`/`warm`, most with `energic`.

`debreath.py` turns them down after generation. It is a **downward expander**, the usual voice-over trick:
1. measure loudness in 10 ms frames; speech level = median of the loud frames;
2. any stretch that stays more than 12 dB under the speech level for at least 100 ms (a pause, a breath, a
   breathy tail) is turned down 15 dB, with 15 ms fades. Short dips between syllables are left alone;
3. nothing is muted, so quiet word endings stay audible.

Two strengths, measured on the full id-01 with `explainer` block 2 (change vs the raw take; S = speech level):

| Setting | Speech (> S-6) | Breathy tails (S-25…S-12) | Pauses/breaths (< S-25) | Heard (Rucci, 2026-12-22) |
|---|---|---|---|---|
| default `--debreath` (15 dB, below 12) | 0.0 dB | **-1.1 dB** (barely touched) | -15.0 dB | fine on speakers, faint breaths on earphones |
| earphone `--debreath 20 --debreath-below 8` | 0.0 dB | **-19.9 dB** | -19.8 dB | to compare |

The default misses the breathy tails right after words; that's what earphones still reveal. The earphone setting
catches them. Risk: word endings that sound cut off abruptly; if so, go back to the default.

```powershell
# copies of existing results: <name>-debreath.wav next to each WAV, originals untouched
uv run debreath.py "..\results\audio8\ref-rucci-*-merged"
# earphone strength (overwrites the -debreath copies)
uv run debreath.py "..\results\audio8\ref-rucci-explainer-blocks" --reduce 20 --below 8
# new generations: apply before saving (recorded in run.json as debreath_db / debreath_below_db)
uv run audio8_tts.py ..\test-scripts\id-01-blocks.txt --ref ..\references\rucci-explainer.wav --merge --debreath 20 --debreath-below 8 --join 0.4
```
Results for comparison: `ref-rucci-explainer-blocks\` (raw `partNN.wav` / `all.wav` + earphone-strength
`-debreath.wav` copies) and `ref-rucci-explainer-blocks-debreath\` (default strength). Same takes (same seed).
Also helps: fewer commas in the script (each one is a breath point).

## Step 5: Experiments

```powershell
# pronunciation traps: numbers, dates, names, English loanwords, abbreviations, a question, an English line
# (id-02.txt is not written yet)
uv run audio8_tts.py ..\test-scripts\id-02.txt --ref ..\references\rucci-calm.wav

# a bad line? regenerate only that one with another seed (other lines stay as they are)
uv run audio8_tts.py ..\test-scripts\id-01.txt --ref ..\references\rucci-calm.wav --only 4 --seed 9

# steadier vs livelier
uv run audio8_tts.py ..\test-scripts\id-01.txt --ref ..\references\rucci-calm.wav --temperature 0.5 --name ref-rucci-calm-t05
uv run audio8_tts.py ..\test-scripts\id-01.txt --ref ..\references\rucci-calm.wav --temperature 0.9 --name ref-rucci-calm-t09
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
| Merged Indonesian part stops after 1–2 sentences (no warning) | Model limitation with long Indonesian text | Shorter blocks (Step 2b) |
| Speech much slower than expected | The clone copies the reference's pace | Use a reference spoken at narration pace |
| Breath at almost every comma/period | The model's "realistic" style, not the reference | `debreath.py` / `--debreath` (Step 4b); fewer commas |
| Warning `no end-of-speech: probably cut off` | Line/part too long for `--max-new-tokens` or the 2048-token limit | Raise `--max-new-tokens`, or split with a blank line (`--merge`) |
| Metallic / grainy sound | Codec decoded in bf16 (the model's `decode_audio()` default on GPU) | Script default `--codec-dtype fp32` (since 2026-12-19); older results were bf16 |
| Foreign accent, flat rhythm (no `--ref`) | The model invents a random speaker, often not Indonesian | Clone an Indonesian voice (Steps 3–4) |
| Gaps between lines sound like a mute button | Every line is a separate generation | `--merge` (Step 2b) |
| Clone doesn't sound like the reference | Noisy clip or wrong transcript | Re-record in a quieter place; fix the `.txt` word for word |
| transformers errors after an upgrade | transformers 5.x installed | Keep `transformers<5` (pyproject) |
| `torch.jit has no attribute script` | torch 2.16+ installed | Keep `torch<2.16` (pyproject), then `uv sync` |

## Files

| File | Purpose |
|---|---|
| `pyproject.toml`, `.python-version`, `uv.lock` | Environment (commit `uv.lock` after `uv sync`) |
| `audio8_tts.py` | Test script (`--ref`, `--seed`, `--only`, `--join`, `--merge`, `--temperature`, `--codec-dtype`, `--debreath`, `--debreath-below`) |
| `debreath.py` | Turn breaths down in existing WAVs (writes `-debreath.wav` copies); also imported by `audio8_tts.py` |
| `..\test-scripts\id-01.txt` | Lab 01 narration, split at each `(jeda)` |
| `..\test-scripts\id-01-blocks.txt` | Same narration in 7 short blocks for `--merge` |
| `..\test-scripts\id-02.txt` | Pronunciation traps (not written yet) |
| `..\references\` | Reference clips (WAV not in git) + transcripts; `ext-*` = not ours, not in git |
| `..\results\audio8\<name>\` | Output WAVs + `run.json`; `ref-ext-*` not in git |
| `..\results\audio8\codec-check-bf16\`, `codec-check-fp32\` | Same tokens, two codec precisions (listen A/B) |
