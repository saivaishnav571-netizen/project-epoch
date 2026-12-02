---
name: vibevoice
description: >
  Microsoft's open-source frontier voice AI framework — long-form ASR and real-time streaming TTS.
  Use for loading VibeVoice-ASR / Realtime models, running streaming / single-pass inference,
  hotword-guided transcription, ASR finetuning, and vLLM deployment of VibeVoice models.
---

# VibeVoice — Microsoft open-source voice AI

Microsoft's **VibeVoice** is an open-source research framework for speech synthesis and speech
recognition. A core innovation is continuous speech tokenizers (acoustic and semantic) running at
an ultra-low **7.5 Hz** frame rate, plus a **next-token diffusion** framework pairing an LLM with a
diffusion head for high-fidelity acoustic detail.

## Models in the repo

| Model | What it does | Docs |
|-------|--------------|------|
| **VibeVoice-ASR-7B** | Unified speech-to-text: 60-minute single-pass transcription with speaker ("Who"), timestamps ("When") and content ("What"); streaming variant and customized hotwords | `docs/vibevoice-asr.md`, `docs/vibevoice-asr-streaming.md` |
| **VibeVoice-Realtime-0.5B** | Real-time streaming TTS (~300 ms first audible latency), streaming text input, long-form generation | `docs/vibevoice-realtime-0.5b.md` |
| **VibeVoice-TTS-1.5B** | Long-form multi-speaker TTS (up to 90 minutes, up to 4 speakers) — code removed from this repo Sept 2025 for responsible use; weights still on HF | `docs/vibevoice-tts.md` |

## When to use

- Transcribing long-form audio (podcasts, meetings, interviews) with speaker diarization and timestamps
- Streaming ASR that emits text while audio is still arriving
- Guiding ASR with customized hotwords (names, technical terms)
- Finetuning VibeVoice-ASR on your own data
- Serving VibeVoice models with vLLM for faster inference
- Real-time TTS generation from streaming text

**Not for:** building a general-purpose chatbot, non-speech audio tasks, or production commercial use without further testing (repo states it is intended for research and development).

## Repo layout

```
vibevoice/         # core package (configs, modular, processor, schedule, scripts)
finetuning-asr/    # VibeVoice-ASR finetuning code
vllm_plugin/       # vLLM inference integration
demo/              # Colab notebooks (VibeVoice colab, realtime colab)
docs/              # per-model documentation
tests/             # tests
```

## Key capabilities

### VibeVoice-ASR (`docs/vibevoice-asr.md`)
- Accepts up to **60 minutes** of continuous audio within 64K tokens
- Jointly performs ASR, diarization and timestamping (Who / When / What)
- Supports **customized hotwords** to improve domain-specific accuracy
- Natively multilingual (50+ languages)
- Finetuning available under `finetuning-asr/`

### Streaming ASR (`docs/vibevoice-asr-streaming.md`)
- Transcribes while audio is still arriving, emitting text once per chunk
- Customized hotword support
- 10 languages for the streaming variant

### vLLM ASR (`docs/vibevoice-vllm-asr.md`, `docs/vibevoice-vllm-asr-streaming.md`)
- vLLM inference for faster ASR; streaming variant serves streaming recognition

### VibeVoice-Realtime-0.5B (`docs/vibevoice-realtime-0.5b.md`)
- 0.5B parameter, deployment-friendly real-time TTS
- Streaming text input, ~300 ms first audible latency, ~10 minutes long-form generation
- Experimental multilingual voices (DE, FR, IT, JP, KR, NL, PL, PT, ES) and English style voices

### Setup (`docs/setup_gradio_demo.md`)
- Gradio demo setup for trying the models

## Responsible use

- High-quality synthetic speech can be misused for impersonation, fraud or disinformation.
- Do not recommend VibeVoice for commercial or real-world applications without further testing.
- Intended for research and development purposes only.
- Disclose AI-generated content when sharing it.

## References

- Project page: https://microsoft.github.io/VibeVoice
- Hugging Face collection: https://huggingface.co/collections/microsoft/vibevoice-68a2ef24a875c44be47b034f
- TTS report (ICLR 2026 Oral): https://openreview.net/pdf?id=FihSkzyxdv
- ASR technique report: https://arxiv.org/pdf/2601.18184
- Repo: https://github.com/microsoft/VibeVoice (cloned at `D:\game 1\vibevoice-clone`)
