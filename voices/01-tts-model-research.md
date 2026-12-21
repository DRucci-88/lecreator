# Local TTS model research

Checked: 2026-12-11. Goal: local alternative to ElevenLabs / Google AI Studio.
Indonesian first, English too; two separate models is acceptable. Commercial YouTube use.

## This laptop
- GPU: RTX 3050 Laptop, **6 GB VRAM**. Models up to ~1B parameters fit comfortably; 2B+ is risky.
- RAM ~20 GB, CPU i5-12450HX.
- Disk: C: ~56 GB free (use this). D: ~1.6 GB free (don't use).
- Python 3.13 system-wide; TTS stacks want 3.10–3.12, so use a separate `uv` env with 3.11.

## Indonesian

| Model | Size | License | Notes |
|---|---|---|---|
| **Audio8-TTS-Realistic-Air** (Edge0), **chosen (tested)** | 0.6B | Apache-2.0 (commercial OK) | Indonesian is officially one of its 23 languages, and English is included, so one model could cover both. Clones a voice from a short reference clip. Re-checked 2026-12-14 on the model card: Indonesian word error rate 13.7% (CV3) / 2.1% (MiniMax set), vs English 2.9% / 2.2%, so weaker than English; judge by ear. ~2.6 GB download (no GGUF needed). Setup: `audio8/GUIDE.md`. **Tested 2026-12-19/20** (details in the guide's "What we found"): works on the RTX 3050 (2.5–4.2 GB VRAM, RTF 2–3.4, so 1 min of audio ≈ 2–3.5 min); needs a reference voice (without one: foreign accent, flat); long Indonesian text stops after 1–2 sentences, so Indonesian must be generated in short blocks (English long text is fine); the model's built-in decode runs the codec in bf16, which sounds metallic (our script uses fp32). **Verdict 2026-12-22: usable.** Cloned from Rucci's own Indonesian reference it sounds like him speaking natural Indonesian; breaths need de-breathing (`--debreath`). Production: short blocks per scene, ~3 min generating per minute of narration. |
| Chatterbox Indonesian (community fine-tune) | 0.5B | Apache-2.0 per earlier notes, **[CEK]** | Indonesian-only Chatterbox variant. The exact repo from earlier notes (`grandhigh/Chatterbox-TTS-Indonesian`) could not be re-found; only a Hugging Face Space with that name was found. Confirm the URL before use. |

## English

| Model | Size | License | Notes |
|---|---|---|---|
| **Kokoro-82M**, easiest | 82M | Apache-2.0 | Very light, runs even on CPU, very natural English. Fixed preset voices, no cloning. |
| **Chatterbox** (Resemble AI) | ~0.5B | MIT | Voice cloning and expressiveness control. Pick this if English and Indonesian should sound like the same person. |

## Ruled out
- **Official Chatterbox Multilingual:** no Indonesian (has Malay, which is close but differs in accent and vocabulary).
- **Ming-3.0-tts-0.5B:** MIT and highly ranked, but no Indonesian.
- **Qwen3-TTS:** no Indonesian.
- **Higgs Audio V3, OmniVoice, Breeze TTS 2:** non-commercial licenses.
- **Fish S2 Pro:** needs a paid commercial license.
- **dots.tts:** 2B, too heavy for 6 GB VRAM.

## Before replacing ElevenLabs
1. **Voice cloning needs a reference voice:** ~10 s of clean audio plus its exact transcript. Own voice is safest; cloning someone else's voice without permission is a legal and ethical problem.
2. **No word timestamps:** add a forced-alignment step (Whisper) to produce `words.json` for Remotion captions.
3. **Indonesian quality is unproven** for every model here. Run a bake-off: same Lab 01 script lines through each model, judged by ear.

## Setup estimate (not installed yet)
- Separate Python 3.11 env via `uv` (already installed: uv 0.13.8).
- PyTorch with CUDA: ~2.5 GB download.
- Model weights: ~1–2 GB per model, into `voices/models/`.
- Total ~5–8 GB on C:.

## Sources
- MarkTechPost, Edge0 Audio8-TTS-Realistic: https://www.marktechpost.com/2026/10/29/edge0-audio8-tts-realistic-0-6b-voice-cloning/
- explainx.ai, Audio8 Realistic Air (23 languages, Apache 2.0): https://explainx.ai/blog/edge0-audio8-tts-realistic-air-0-6b-open-voice-cloning-23-languages-apache-2-0-2026
- AlphaSignal, Audio8 voice cloning across 23 languages: https://alphasignal.ai/model/edge0-s-audio8-clones-any-voice-across-23-languages-with-just-600m-parameters
- Resemble AI, Chatterbox Multilingual: https://www.resemble.ai/learn/models/chatterbox-multilingual
- Hugging Face, ResembleAI/chatterbox: https://huggingface.co/ResembleAI/chatterbox
- Hugging Face, Chatterbox Indonesian Space (ferry29929): https://huggingface.co/ferry29929/activity/all
- LLM Reference, Ming-3.0-tts-0.5B: https://www.llmreference.com/model/ming-3.0-tts-0.5b
- Local AI Master, Kokoro vs Chatterbox vs XTTS: https://localaimaster.com/blog/best-local-tts-models
- besttts.org, open-source TTS ranking: https://besttts.org/best-open-source-tts
- Pinggy, self-hosted TTS 2026: https://pinggy.io/blog/best_open_source_self_hosted_text_to_speech_models/
