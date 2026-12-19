"""Audio8-TTS-Realistic-Air test: read lines from a text file, write one WAV per line.

Usage (from voices/audio8):
    uv run audio8_tts.py ../test-scripts/id-01.txt                     # no reference: the model invents a voice
    uv run audio8_tts.py ../test-scripts/id-01.txt --seed 7            # another invented voice
    uv run audio8_tts.py ../test-scripts/id-01.txt --ref ../references/rucci-01.wav --join
    uv run audio8_tts.py ../test-scripts/id-01.txt --ref ../references/rucci-01.wav --only 3,5
"""
import argparse
import json
import os
import time
from pathlib import Path

VOICES_DIR = Path(__file__).resolve().parent.parent  # .../voices
os.environ.setdefault("HF_HOME", str(VOICES_DIR / "models"))  # before importing transformers

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
import torch  # noqa: E402
from transformers import AutoModel, AutoProcessor  # noqa: E402

MODEL_ID = "Edge0/Audio8-TTS-Realistic-Air"
# trust_remote_code runs Python files from the model repo. Pinning the commit means we always run the
# exact code that was reviewed (2026-12-14), even if the repo changes later.
REVISION = "6bf7a980759d8022a66922ee975dab99229a2dd9"
SAMPLES_PER_TOKEN = 2048  # codec: one generated token = 2048 audio samples (~46 ms at 44.1 kHz)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("text_file", help="UTF-8 text file; one line = one audio file; lines starting with # are skipped")
    ap.add_argument("--ref", help="reference voice WAV (mono, 44.1 kHz, ~5-15 s) to clone")
    ap.add_argument("--ref-text", help="exact transcript of --ref (default: read the .txt next to the WAV)")
    ap.add_argument("--seed", type=int, default=42, help="random seed; same seed + settings = same result")
    ap.add_argument("--temperature", type=float, default=0.7, help="lower = steadier, higher = livelier but riskier")
    ap.add_argument("--top-p", type=float, default=0.9)
    ap.add_argument("--top-k", type=int, default=50)
    ap.add_argument("--max-new-tokens", type=int, default=1024, help="upper limit per line (1024 = ~47 s of audio)")
    ap.add_argument("--only", help="comma-separated line numbers to (re)generate, e.g. 3,5")
    ap.add_argument("--name", help="output folder name (default: ref-<wav name> or noref-seed<N>)")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    ap.add_argument("--join", nargs="?", type=float, const=0.6, default=None, metavar="PAUSE",
                    help="also write all.wav: every line of this run joined, PAUSE seconds apart (default 0.6)")
    args = ap.parse_args()

    ref_text = None
    if args.ref:
        ref = Path(args.ref)
        info = sf.info(ref)
        if info.samplerate != 44100 or info.channels != 1:
            raise SystemExit(f"{ref.name} is {info.samplerate} Hz, {info.channels} channel(s). The model wants mono 44.1 kHz:\n"
                             f'  ffmpeg -i "{ref}" -ac 1 -ar 44100 "{ref.with_name(ref.stem + "-44k.wav")}"')
        ref_text = args.ref_text or ref.with_suffix(".txt").read_text(encoding="utf-8").strip()
        print(f"reference: {ref.name} ({info.duration:.1f}s) | transcript: {ref_text}")

    name = args.name or (f"ref-{Path(args.ref).stem}" if args.ref else f"noref-seed{args.seed}")
    out_dir = VOICES_DIR / "results" / "audio8" / name
    out_dir.mkdir(parents=True, exist_ok=True)

    dtype = torch.bfloat16 if args.device == "cuda" else torch.float32
    print(f"torch {torch.__version__} | device={args.device} | dtype={dtype} | HF_HOME={os.environ['HF_HOME']}")
    t0 = time.perf_counter()
    processor = AutoProcessor.from_pretrained(MODEL_ID, revision=REVISION, trust_remote_code=True)
    model = AutoModel.from_pretrained(MODEL_ID, revision=REVISION, trust_remote_code=True, dtype=dtype).eval().to(args.device)
    sr = model.config.codec_sample_rate
    print(f"model ready in {time.perf_counter() - t0:.1f}s | output {sr} Hz")

    lines = [l.strip() for l in Path(args.text_file).read_text(encoding="utf-8").splitlines()]
    lines = [l for l in lines if l and not l.startswith("#")]
    only = {int(n) for n in args.only.split(",")} if args.only else None

    total_audio = total_gen = 0.0
    joined = []
    for i, line in enumerate(lines, 1):
        if only and i not in only:
            continue
        torch.manual_seed(args.seed)  # reset per line, so regenerating one line with --only gives the same result
        if args.device == "cuda":
            torch.cuda.reset_peak_memory_stats()
        t = time.perf_counter()
        ref_kwargs = {"reference_audio": [str(args.ref)], "reference_text": [ref_text]} if args.ref else {}
        inputs = processor(text=[line], return_tensors="pt", **ref_kwargs)
        inputs = {k: v.to(args.device) for k, v in inputs.items()}
        with torch.inference_mode():
            out = model.generate(**inputs, max_new_tokens=args.max_new_tokens, do_sample=True,
                                 temperature=args.temperature, top_p=args.top_p, top_k=args.top_k,
                                 return_dict_in_generate=True)
            waves, lengths = model.decode_audio(out.codes)
        audio = waves[0, : int(lengths[0])].float().cpu().numpy()
        gen = time.perf_counter() - t
        dur = len(audio) / sr

        wav = out_dir / f"line{i:02d}.wav"
        sf.write(wav, audio, sr)
        vram = f" | peak VRAM {torch.cuda.max_memory_allocated() / 2**30:.1f} GB" if args.device == "cuda" else ""
        warn = "  <- hit --max-new-tokens, may be cut off" if len(audio) >= args.max_new_tokens * SAMPLES_PER_TOKEN else ""
        print(f"[{i:02d}] {dur:5.1f}s audio in {gen:5.1f}s (RTF {gen / max(dur, 1e-6):.2f}){vram} -> {wav.name}{warn}")
        total_audio += dur
        total_gen += gen
        if args.join is not None:
            if joined:
                joined.append(np.zeros(int(args.join * sr), dtype=audio.dtype))
            joined.append(audio)

    # Remember exactly how this folder was made, so a good result can be reproduced later.
    (out_dir / "run.json").write_text(json.dumps({
        "model": MODEL_ID, "revision": REVISION, "text_file": str(args.text_file), "ref": args.ref, "ref_text": ref_text,
        "seed": args.seed, "temperature": args.temperature, "top_p": args.top_p, "top_k": args.top_k,
        "max_new_tokens": args.max_new_tokens, "only": args.only, "device": args.device, "dtype": str(dtype),
    }, ensure_ascii=False, indent=1), encoding="utf-8")

    if joined:
        all_audio = np.concatenate(joined)
        sf.write(out_dir / "all.wav", all_audio, sr)
        print(f"joined: {len(joined) // 2 + 1} lines, {args.join:.1f}s pause -> all.wav ({len(all_audio) / sr:.1f}s)")
    if total_audio:
        print(f"total: {total_audio:.1f}s audio, {total_gen:.1f}s generating, RTF {total_gen / total_audio:.2f}")
    print(f"output: {out_dir}")


if __name__ == "__main__":
    main()
