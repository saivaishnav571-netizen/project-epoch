# Tutor voice — VibeVoice narration

The animated tutor (Prof. Epoch) narrates each lesson scene with **pre-generated
VibeVoice-Realtime-0.5B** audio instead of the browser's default speech voice.

## What changed

- `js/tutor-animation.js` — the 🔊 **voice** button in the tutor control bar now
  plays a pre-generated clip for the current scene (`_playSceneAudio()`), with:
  - pause/resume tied to the player transport,
  - playback-rate sync with the speed control,
  - automatic fallback to the Web Speech API if a clip is missing or fails.
- `assets/voice/<chapter>-<idx>.mp3` — 29 narration clips (≈2.8 MB total,
  ≈368 s of speech), one per scene across all seven chapters.
- `assets/narrations.json` — the extracted narration text used to generate them.
- `vibevoice-clone/batch_tts.py` — batch generator built on the repo's
  `realtime_model_inference_from_file.py` demo.

Voice is still opt-in: the tutor only speaks after the learner presses 🔊
(browser autoplay rules block automatic audio).

## File naming

`assets/voice/<chapterId>-<sceneIndex>.mp3`, e.g. `neuron-0.mp3`, `loss-2.mp3`,
`forge-3.mp3`. The player builds this key from `this.chapterId` and
`this.sceneIdx`, so adding a chapter only requires adding its clips.

## Regenerating the audio

```powershell
cd vibevoice-clone

# one-time environment
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu124
.\.venv\Scripts\python.exe -m pip install "transformers==4.51.3" accelerate diffusers librosa soundfile scipy ml-collections absl-py safetensors
.\.venv\Scripts\python.exe -m pip install -e . --no-deps

# 1) extract narration text from js/tutor-scripts.js (from the project root)
#    writes assets/narrations.json

# 2) generate WAVs
.\.venv\Scripts\python.exe batch_tts.py --narrations ..\assets\narrations.json `
    --out_dir outputs\tutor --speaker en-Carter_man --device cuda

# 3) convert to compact MP3s (from the project root)
Get-ChildItem vibevoice-clone\outputs\tutor\*.wav | ForEach-Object {
  ffmpeg -hide_banner -loglevel error -y -i $_.FullName `
    -codec:a libmp3lame -b:a 64k -ac 1 ("assets\voice\" + $_.BaseName + ".mp3")
}
```

## Choosing a different voice

Available English presets in `vibevoice-clone/demo/voices/streaming_model/`:

| Preset | Voice |
|---|---|
| `en-Carter_man` | warm male (current tutor voice) |
| `en-Davis_man` | male |
| `en-Frank_man` | male |
| `en-Mike_man` | male |
| `en-Emma_woman` | female |
| `en-Grace_woman` | female |

Change `--speaker` and regenerate. To use a different voice for only some
chapters, pass `--only neuron-0,loss-2` and re-run just those clips.

## Notes / limits

- VibeVoice-Realtime is **English only**; narrations were already clean English
  (no math symbols), so no sanitising was needed beyond typographic punctuation.
- Generation ran on an RTX 4060 (8 GB) at roughly real time; the 29 clips took
  about 8 minutes.
- VibeVoice is a Microsoft research release. Use responsibly and disclose that
  narration is AI-generated.
