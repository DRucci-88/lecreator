"""Kokoro-82M test: read lines from a text file, write one WAV (+ word timings) per line.

Usage (from voices/kokoro):
    uv run kokoro_tts.py ../naskah-uji/en-01.txt
    uv run kokoro_tts.py ../naskah-uji/en-01.txt --voice am_michael --speed 0.95
"""
import argparse
import json
import os
import time
from pathlib import Path

VOICES_DIR = Path(__file__).resolve().parent.parent  # .../voices
# Keep downloaded model files inside voices/models (gitignored). Must be set before
# importing kokoro, because huggingface_hub reads it at import time.
os.environ.setdefault("HF_HOME", str(VOICES_DIR / "models"))

import soundfile as sf  # noqa: E402
import torch  # noqa: E402
from kokoro import KPipeline  # noqa: E402

SAMPLE_RATE = 24_000  # Kokoro always outputs 24 kHz mono


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("text_file", help="UTF-8 text file; one line = one audio file; lines starting with # are skipped")
    ap.add_argument("--voice", default="af_heart", help="voice id, e.g. af_heart, af_bella, am_michael, bf_emma, bm_george")
    ap.add_argument("--lang", default="a", help="a = American English, b = British English, j = Japanese (needs misaki[ja] + unidic download, see GUIDE-ja.md)")
    ap.add_argument("--speed", type=float, default=1.0, help="1.0 = normal; 0.9 slower, 1.1 faster")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    ap.add_argument("--show-phonemes", action="store_true", help="print the phonemes Kokoro actually speaks")
    args = ap.parse_args()
    
    out_dir = VOICES_DIR / "hasil" / "kokoro" / args.voice
    out_dir.mkdir(parents=True, exist_ok=True)

    print(f"torch {torch.__version__} | device={args.device} | voice={args.voice} | HF_HOME={os.environ['HF_HOME']}")
    t0 = time.perf_counter()
    pipeline = KPipeline(lang_code=args.lang, repo_id="hexgrad/Kokoro-82M", device=args.device)
    print(f"pipeline ready in {time.perf_counter() - t0:.1f}s")

    lines = [l.strip() for l in Path(args.text_file).read_text(encoding="utf-8").splitlines()]
    lines = [l for l in lines if l and not l.startswith("#")]

    total_audio = total_gen = 0.0
    for i, line in enumerate(lines, 1):
        t = time.perf_counter()
        chunks, words, offset = [], [], 0.0
        # Kokoro splits long text into chunks; each result has .phonemes, .audio, and .tokens (word timings).
        for r in pipeline(line, voice=args.voice, speed=args.speed):
            if r.audio is None:
                continue
            if args.show_phonemes:
                print(f"     phonemes: {r.phonemes}")
            for tok in getattr(r, "tokens", None) or []:
                if getattr(tok, "start_ts", None) is not None and getattr(tok, "end_ts", None) is not None:
                    words.append({"word": tok.text, "start": round(offset + tok.start_ts, 3), "end": round(offset + tok.end_ts, 3)})
            chunks.append(r.audio)
            offset += len(r.audio) / SAMPLE_RATE
        audio = torch.cat(chunks).numpy()
        gen = time.perf_counter() - t
        dur = len(audio) / SAMPLE_RATE

        wav = out_dir / f"line{i:02d}.wav"
        sf.write(wav, audio, SAMPLE_RATE)
        if words:
            wav.with_suffix(".words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1), encoding="utf-8")
        total_audio += dur
        total_gen += gen
        print(f"[{i:02d}] {dur:5.1f}s audio in {gen:5.2f}s (RTF {gen / dur:.2f}) words={len(words):3d} -> {wav.name}")

    if total_audio:
        print(f"total: {total_audio:.1f}s audio, {total_gen:.1f}s generating, RTF {total_gen / total_audio:.2f}")
    print(f"output: {out_dir}")


if __name__ == "__main__":
    main()
