"""De-breath: turn down breaths and breathy word tails in generated speech.

How it works (a "downward expander", the usual voice-over trick):
  1. Measure loudness in 10 ms frames; the typical speech level = median of the loud frames.
  2. Any stretch that stays more than BELOW dB under that level for at least MIN_MS is a pause,
     a breath, or a breathy tail after a word. Short dips between syllables are left alone.
  3. Those stretches are turned down by REDUCE dB (not muted: quiet word endings stay audible),
     with ~15 ms fades so there are no clicks.

Usage (from voices/audio8), on files you already have:
    uv run debreath.py ../results/audio8/ref-rucci-warm-merged              # every part/line/all WAV in it
    uv run debreath.py ../results/audio8/ref-rucci-*-merged --reduce 20     # stronger
    uv run debreath.py some.wav --below 15                                  # touch only quieter stuff
Writes <name>-debreath.wav next to each input; the original stays untouched.
audio8_tts.py --debreath applies the same function to new generations.
"""
import argparse
import glob
from pathlib import Path

import numpy as np
import soundfile as sf


def debreath(audio: np.ndarray, sr: int, reduce_db: float = 15.0, below_db: float = 12.0,
             min_ms: float = 100.0, frame_ms: float = 10.0, fade_ms: float = 15.0):
    """Return (processed audio, number of stretches turned down, seconds turned down)."""
    w = max(1, int(sr * frame_ms / 1000))
    n = len(audio) // w
    if n < 3:
        return audio, 0, 0.0
    frames = audio[: n * w].reshape(n, w)
    level = 10 * np.log10(np.mean(frames.astype(np.float64) ** 2, axis=1) + 1e-12)  # dB per frame
    speech = np.median(level[level > level.max() - 30])  # typical speech loudness
    quiet = level < speech - below_db

    gain = np.ones(n)
    g = 10 ** (-reduce_db / 20)
    min_frames = int(np.ceil(min_ms / frame_ms))
    count, total = 0, 0
    i = 0
    while i < n:
        if not quiet[i]:
            i += 1
            continue
        j = i
        while j < n and quiet[j]:
            j += 1
        if j - i >= min_frames:
            # leave one frame at each edge so the fade happens inside the quiet stretch, not on the word
            s, e = (i + 1 if i > 0 else 0), (j - 1 if j < n else n)
            gain[s:e] = g
            count += 1
            total += e - s
        i = j

    per_sample = np.repeat(gain, w)
    per_sample = np.concatenate([per_sample, np.full(len(audio) - len(per_sample), gain[-1])])
    k = max(1, int(sr * fade_ms / 1000))
    padded = np.pad(per_sample, (k // 2, k - 1 - k // 2), mode="edge")
    smooth = np.convolve(padded, np.ones(k) / k, mode="valid")  # moving average = linear fades
    return (audio * smooth).astype(audio.dtype), count, total * frame_ms / 1000


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="+", help="WAV files or result folders (wildcards OK)")
    ap.add_argument("--reduce", type=float, default=15.0, help="how much to turn breaths down, dB (default 15)")
    ap.add_argument("--below", type=float, default=12.0,
                    help="treat stretches this many dB under the speech level as breath/pause (default 12)")
    ap.add_argument("--min-ms", type=float, default=100.0, help="ignore quiet stretches shorter than this (default 100)")
    args = ap.parse_args()

    files = []
    for p in args.paths:
        for q in (glob.glob(p) or [p]):
            q = Path(q)
            if q.is_dir():
                files += sorted(f for f in q.glob("*.wav") if not f.stem.endswith("-debreath"))
            elif q.suffix.lower() == ".wav" and not q.stem.endswith("-debreath"):
                files.append(q)
    if not files:
        raise SystemExit("no WAV files found")

    for f in files:
        audio, sr = sf.read(f, dtype="float32")
        out, count, secs = debreath(audio, sr, args.reduce, args.below, args.min_ms)
        dst = f.with_name(f.stem + "-debreath.wav")
        sf.write(dst, out, sr)
        print(f"{f.parent.name}/{f.name}: {count} stretches, {secs:.1f}s turned down {args.reduce:.0f} dB -> {dst.name}")


if __name__ == "__main__":
    main()
