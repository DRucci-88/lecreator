# Background knowledge: local AI for TTS

A working map of the field, focused on running TTS on this laptop
(Windows 11, RTX 3050 Laptop 6 GB VRAM). Written 2026-12-13.

## 1. How the pieces relate

- **NLP (Natural Language Processing):** the whole field of computers handling language. It includes translation, classification, speech recognition, TTS, and LLMs.
- **LLM (Large Language Model):** a model that predicts the next *token* (a piece of text). Claude, Llama and Qwen are LLMs.
- **TTS (text-to-speech):** text in, audio out.
- **ASR / STT (speech-to-text):** audio in, text out. Whisper is the best-known example; we use it to get word timings back.

Modern TTS models are largely **LLMs that speak**. The pipeline:

```
text → normalization → tokens → [language model] → audio tokens → [codec / vocoder] → waveform (.wav)
```

- **Text normalization:** turning "2026" into "dua ribu dua puluh enam" and "dr." into "dokter". Most pronunciation bugs start here, especially in Indonesian.
- **Audio codec / vocoder:** turns the model's audio tokens into an actual sound wave. Its quality largely decides whether the voice sounds "metallic" or natural.

This is why TTS tools use LLM vocabulary: parameters, tokens, quantization, context length.

## 2. Parameters and memory: the most useful formula

A model is billions of numbers (*parameters*, or *weights*). Memory needed is roughly **parameters × bytes per parameter**, plus about 20–50% for working memory.

| Precision | Bytes per param | 0.6B model | 7B model |
|---|---|---|---|
| FP32 (full) | 4 | 2.4 GB | 28 GB |
| FP16 / BF16 (half) | 2 | 1.2 GB | 14 GB |
| INT8 / Q8 | 1 | 0.6 GB | 7 GB |
| 4-bit / Q4 | ~0.5 | 0.3 GB | ~4 GB |

**For the 6 GB RTX 3050:** a 0.5–1B TTS model in FP16 fits easily. That's why every shortlisted model is in that range. A 7B LLM only fits at 4-bit.

**VRAM vs RAM:** VRAM is the GPU's own memory and it's fast. If a model doesn't fit there, it spills into system RAM or runs on the CPU, which is 10–50× slower.

## 3. Quantization

Quantization means storing weights at lower precision, for example 16-bit down to 4-bit, to save memory and gain speed at some cost in quality.

- Names like **Q4_K_M**, **Q5_K_M** and **Q8_0** are llama.cpp quantization levels. The number is roughly the bits per weight. `Q4_K_M` is the popular balance point for LLMs; `Q8_0` is nearly lossless.
- **For TTS, avoid quantizing if the model fits.** Audio degrades more audibly than text: quantized TTS can sound buzzy or lose prosody. Our 0.6B models run fine at FP16.
- **GPTQ, AWQ and EXL2** are GPU-specific quantization formats, mostly for LLMs. Not needed for TTS.

## 4. File formats

| Format | What it is | Notes |
|---|---|---|
| **safetensors** | Hugging Face's standard weights format | Safe: pure data, can't run code. Prefer it. |
| **.pt / .pth / .bin / .ckpt** | PyTorch "pickle" files | **Can execute arbitrary code when loaded.** Only load these from trusted sources. |
| **GGUF** | Single-file format from llama.cpp | Weights + metadata + quantization in one file. Dominant for local LLMs (Ollama, LM Studio). Rare for TTS. |
| **ONNX** | Cross-platform model graph | Runs on ONNX Runtime, on CPU or GPU, without PyTorch. Kokoro has ONNX builds, which makes it easy to run. |

## 5. Runtimes (the engine that runs the model)

| Runtime | Used for | On this Windows + NVIDIA laptop |
|---|---|---|
| **PyTorch + CUDA** | Almost all new TTS models | ✅ The main path. CUDA is NVIDIA's GPU computing layer. |
| **llama.cpp / Ollama / LM Studio** | Local LLMs in GGUF | ✅ Great for chat or writing models. Mostly not for TTS. |
| **ONNX Runtime** | Portable deployment | ✅ Lightweight option. |
| **vLLM / SGLang** | High-throughput LLM serving | ⚠️ Linux-first. Overkill here. |
| **MLX** | Apple's framework for M-series Macs | ❌ **Not relevant.** It runs only on Apple Silicon. When a model says "MLX build available", ignore it. |

## 6. What "support" can mean

When a model page says "supports X", check which kind of support it means:

1. **Language support:** was the model actually *trained* on Indonesian audio? "23 languages" can hide big quality differences between them. Indonesian is mid-resource: often supported, rarely the best-tested language.
2. **Hardware support:** the RTX 3050 is the Ampere generation, which supports FP16 and BF16 well. CPU-only works but is slow for most models (Kokoro is the exception).
3. **OS support:** many AI repos are **Linux-first**. On Windows you may hit compilation errors or missing packages. Fallbacks: WSL2 (Linux inside Windows), or the Ubuntu laptop.
4. **License support:** "open weights" ≠ "free for commercial use" (see section 8).

## 7. Hugging Face

Hugging Face is "GitHub for models". Things to know:

- **Model card:** the README. Read it for languages, license, VRAM needs and example code.
- **Spaces:** free browser demos. **Try a model in its Space before installing anything.** This is the cheapest bake-off.
- **Cache:** downloads go to `~/.cache/huggingface` by default. Setting `HF_HOME=C:\le\lecreator\voices\models` keeps them in this folder; it's already gitignored.
- **Gated models:** some require accepting terms on the website first.
- **`trust_remote_code=True`:** lets a model run *its own Python code* from the repo. **Audio8 needs this** because it ships custom code. It's normal, but it means you're executing someone else's code, so only do it for repos you trust.

## 8. Licenses (important for a YouTube channel)

- ✅ **Apache-2.0, MIT:** commercial use OK.
- ❌ **CC-BY-NC, "research only", "non-commercial":** not allowed on a monetized channel.
- ⚠️ **Code and weights can have different licenses.** Check the weights.
- ⚠️ **Dataset attribution:** some fine-tunes (e.g. on Mozilla Common Voice or FLEURS) require crediting the dataset.
- ⚠️ **Voice rights are separate from model rights.** Cloning a real person's voice without consent is a legal and ethical problem whatever the license says.

## 9. TTS-specific terms

- **Zero-shot voice cloning:** copying a voice from a short sample (~10 s) without training. Quality depends heavily on a clean reference: no music, no echo, plus an exact transcript.
- **Fine-tuning:** actually training the model on hours of one voice or language. Better results, much more work and GPU time.
- **Sample rate:** 24 kHz is common for TTS; video uses 48 kHz. FFmpeg resamples easily.
- **RTF (real-time factor):** generation time ÷ audio length. RTF 0.5 means 10 s of audio takes 5 s to make.
- **Chunking:** most models do poorly with long text. Feed one sentence or paragraph at a time. This matches the one-audio-file-per-scene setup.
- **Seed / determinism:** the same text can come out slightly different each run. Fix the random seed to reproduce a take.
- **Watermarking:** some models embed an inaudible watermark. Chatterbox does this, for example. That's fine for YouTube; just know it's there.
- **Forced alignment:** given known text plus audio, find each word's timestamp. Captions need it, because local models don't return timings the way ElevenLabs does.
- **Evaluation:** MOS (Mean Opinion Score) means human listeners rate 1–5, and that's essentially the bake-off. WER/CER (word or character error rate) means running Whisper on the output and checking whether it says the right words. That catches mispronunciations automatically.

## 10. Indonesian-specific pitfalls

- **Numbers, dates, abbreviations:** "Rp15.000", "abad ke-3", "dll." Normalize them in the script beforehand, e.g. write "lima belas ribu rupiah".
- **English loanwords and names** (Stoic, Marcus Aurelius, *mindset*): often mispronounced. Test these specifically.
- **Malay ≠ Indonesian:** a "Malay" model will sound like a Malaysian speaker.
- **Code-switching** (mixing Indonesian and English in one sentence) is hard for most models.

## 11. Practical habits that save hours

1. **One virtual environment per model.** TTS models often need conflicting PyTorch versions; mixing them is the classic "dependency hell".
2. **Pin versions** (`uv` lockfile) so a setup that works keeps working.
3. **First check:** `python -c "import torch; print(torch.cuda.is_available())"`. If it prints `False`, you installed the CPU-only PyTorch build, which is the most common mistake.
4. **Watch VRAM** with `nvidia-smi` while generating. Close browsers or games that use the GPU.
5. **Laptop thermals:** long batch runs heat the GPU. Plug in and use performance mode.
