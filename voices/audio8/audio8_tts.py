"""Audio8-TTS-Realistic-Air test: read lines from a text file, write one WAV per line.

Usage (from voices/audio8):
    uv run audio8_tts.py ../test-scripts/id-01.txt                     # no reference: the model invents a voice
    uv run audio8_tts.py ../test-scripts/id-01.txt --seed 7            # another invented voice
    uv run audio8_tts.py ../test-scripts/id-01.txt --ref ../references/rucci-01.wav --join
    uv run audio8_tts.py ../test-scripts/id-01.txt --ref ../references/rucci-01.wav --only 3,5
    uv run audio8_tts.py ../test-scripts/id-01.txt --merge             # whole text in one go (smooth flow)
    uv run audio8_tts.py ../test-scripts/id-01-blocks.txt --ref ../references/rucci-explainer.wav --merge --debreath

--merge: consecutive lines become one text, generated in one go (partNN.wav). A blank line starts a
new part. Limit: prompt + audio must fit in 2048 tokens (~95 s minus the prompt; a reference voice
uses part of it), so split long scripts into parts of ~30-60 s with blank lines.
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

from debreath import debreath  # noqa: E402  (same folder)

MODEL_ID = "Edge0/Audio8-TTS-Realistic-Air"
# trust_remote_code runs Python files from the model repo. Pinning the commit means we always run the
# exact code that was reviewed (2026-12-14), even if the repo changes later.
REVISION = "6bf7a980759d8022a66922ee975dab99229a2dd9"
SAMPLES_PER_TOKEN = 2048  # codec: one generated token = 2048 audio samples (~46 ms at 44.1 kHz)
MAX_SEQ_LEN = 2048  # model limit: prompt (text + reference) + generated audio tokens


def read_parts(text_file: str, merge: bool) -> list[str]:
    """One part per line; with merge, one part per block of consecutive lines (blank line = new part)."""
    parts, block = [], []
    for raw in Path(text_file).read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if line.startswith("#"):
            continue  # comments never split a block
        if not line:
            if block:
                parts.append(" ".join(block))
                block = []
            continue
        if merge:
            block.append(line)
        else:
            parts.append(line)
    if block:
        parts.append(" ".join(block))
    return parts


def decode(model, codes: torch.Tensor, device: str, codec_dtype: torch.dtype) -> np.ndarray:
    """Tokens -> waveform. Same steps as the model's decode_audio(), but with the codec in codec_dtype:
    decode_audio() always moves the codec to the model's dtype (bf16 on GPU)."""
    codec = model.load_codec(device=device, dtype=codec_dtype)
    valid = (codes >= 0).all(dim=0)  # codes: [codebooks, frames]; -1 = padding
    length = int(valid.sum().item())
    if length == 0:
        return np.zeros(0, dtype=np.float32)
    return codec.decode(codes[:, :length].unsqueeze(0))[0, 0].float().cpu().numpy()


def fade(audio: np.ndarray, sr: int, ms: float = 15) -> np.ndarray:
    """Short fade in/out so a cut between two clips doesn't click."""
    n = min(int(sr * ms / 1000), len(audio) // 2)
    if n:
        audio = audio.copy()
        ramp = np.linspace(0.0, 1.0, n, dtype=audio.dtype)
        audio[:n] *= ramp
        audio[-n:] *= ramp[::-1]
    return audio


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("text_file", help="UTF-8 text file; one line = one audio file; lines starting with # are skipped")
    ap.add_argument("--ref", help="reference voice WAV (mono, 44.1 kHz, ~5-15 s) to clone")
    ap.add_argument("--ref-text", help="exact transcript of --ref (default: read the .txt next to the WAV)")
    ap.add_argument("--seed", type=int, default=42, help="random seed; same seed + settings = same result")
    ap.add_argument("--temperature", type=float, default=0.7, help="lower = steadier, higher = livelier but riskier")
    ap.add_argument("--top-p", type=float, default=0.9)
    ap.add_argument("--top-k", type=int, default=50)
    ap.add_argument("--max-new-tokens", type=int, default=None,
                    help="upper limit per line/part (default 1024 = ~47 s; with --merge, as much as the model allows)")
    ap.add_argument("--merge", action="store_true",
                    help="generate consecutive lines as one text (smooth flow); a blank line starts a new part")
    ap.add_argument("--only", help="comma-separated line (or part) numbers to (re)generate, e.g. 3,5")
    ap.add_argument("--name", help="output folder name (default: ref-<wav name> or noref-seed<N>, plus -merged)")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    ap.add_argument("--codec-dtype", choices=["fp32", "bf16"], default="fp32",
                    help="precision of the codec (tokens -> waveform). The model's own decode_audio() uses bf16 "
                         "on GPU, which can sound metallic; fp32 costs ~0.7 GB more VRAM")
    ap.add_argument("--debreath", nargs="?", type=float, const=15.0, default=None, metavar="DB",
                    help="turn breaths/breathy tails down by DB (default 15) before saving; see debreath.py")
    ap.add_argument("--debreath-below", type=float, default=12.0, metavar="DB",
                    help="with --debreath: treat stretches this many dB under the speech level as breath "
                         "(default 12; 8 also catches breathy word tails = earphone strength)")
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

    if args.max_new_tokens is None:
        args.max_new_tokens = MAX_SEQ_LEN if args.merge else 1024  # the model caps it at 2048 - prompt anyway
    name = args.name or (f"ref-{Path(args.ref).stem}" if args.ref else f"noref-seed{args.seed}")
    if args.merge and not args.name:
        name += "-merged"
    out_dir = VOICES_DIR / "results" / "audio8" / name
    out_dir.mkdir(parents=True, exist_ok=True)

    dtype = torch.bfloat16 if args.device == "cuda" else torch.float32
    print(f"torch {torch.__version__} | device={args.device} | dtype={dtype} | HF_HOME={os.environ['HF_HOME']}")
    t0 = time.perf_counter()
    processor = AutoProcessor.from_pretrained(MODEL_ID, revision=REVISION, trust_remote_code=True)
    model = AutoModel.from_pretrained(MODEL_ID, revision=REVISION, trust_remote_code=True, dtype=dtype).eval().to(args.device)
    sr = model.config.codec_sample_rate
    codec_dtype = torch.float32 if args.codec_dtype == "fp32" or args.device == "cpu" else torch.bfloat16
    print(f"model ready in {time.perf_counter() - t0:.1f}s | output {sr} Hz")

    lines = read_parts(args.text_file, args.merge)
    prefix = "part" if args.merge else "line"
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
            audio = decode(model, out.codes[0], args.device, codec_dtype)
        gen = time.perf_counter() - t
        dur = len(audio) / sr
        breath = ""
        if args.debreath is not None:
            audio, count, secs = debreath(audio, sr, reduce_db=args.debreath, below_db=args.debreath_below)
            breath = f" | debreath {count}x {secs:.1f}s"

        wav = out_dir / f"{prefix}{i:02d}.wav"
        sf.write(wav, audio, sr)
        vram = f" | peak VRAM {torch.cuda.max_memory_allocated() / 2**30:.1f} GB" if args.device == "cuda" else ""
        # finished = the model emitted its end-of-speech token. If not, it ran out of tokens mid-sentence.
        warn = "" if bool(out.finished[0]) else \
            "  <- no end-of-speech: probably cut off (raise --max-new-tokens, or split the part with a blank line)"
        print(f"[{i:02d}] {dur:5.1f}s audio in {gen:5.1f}s (RTF {gen / max(dur, 1e-6):.2f}){vram}{breath} -> {wav.name}{warn}")
        total_audio += dur
        total_gen += gen
        if args.join is not None:
            if joined:
                joined.append(np.zeros(int(args.join * sr), dtype=audio.dtype))
            joined.append(fade(audio, sr))

    # Remember exactly how this folder was made, so a good result can be reproduced later.
    (out_dir / "run.json").write_text(json.dumps({
        "model": MODEL_ID, "revision": REVISION, "text_file": str(args.text_file), "ref": args.ref, "ref_text": ref_text,
        "seed": args.seed, "temperature": args.temperature, "top_p": args.top_p, "top_k": args.top_k,
        "max_new_tokens": args.max_new_tokens, "merge": args.merge, "only": args.only, "codec_dtype": args.codec_dtype, "debreath_db": args.debreath,
        "debreath_below_db": args.debreath_below if args.debreath is not None else None,
        "device": args.device, "dtype": str(dtype),
    }, ensure_ascii=False, indent=1), encoding="utf-8")

    if joined:
        all_audio = np.concatenate(joined)
        sf.write(out_dir / "all.wav", all_audio, sr)
        print(f"joined: {len(joined) // 2 + 1} {prefix}s, {args.join:.1f}s pause -> all.wav ({len(all_audio) / sr:.1f}s)")
    if total_audio:
        print(f"total: {total_audio:.1f}s audio, {total_gen:.1f}s generating, RTF {total_gen / total_audio:.2f}")
    print(f"output: {out_dir}")


if __name__ == "__main__":
    main()
