# Sound effects

EPOCH's one-shots are generated offline by `tools/generate-sfx.py` and committed in
`assets/sfx/`. They are 48 kHz, 16-bit mono PCM WAVs. `js/audio.js` fetches and
decodes them after boot, then prefers them over the original WebAudio synth. If a
file is missing, blocked or cannot be decoded, the synth voice for that name still
plays, so an old checkout or a failed request never makes the game silent.

Nothing here is sampled from a recording. Every sound is synthesised from noise,
sine partials, simple modal bodies and a small synthetic room.

## Regenerate

Requires Python 3 with `numpy` and `scipy`:

```sh
python tools/generate-sfx.py
```

The script rewrites every file in `assets/sfx/`. It is deterministic, so a rerun
produces the same palette.

## Palette and use

| File | `Sound.sfx()` names | Used for | Construction |
| --- | --- | --- | --- |
| `ui-click.wav` | `click` | buttons, dialogue advance | struck 880 Hz body plus a 3.2 kHz tick |
| `ui-hover.wav` | `hover` | pointer over controls | short 1.58 kHz sine and filtered air |
| `ui-open.wav` | `open` | panels, stations, world entry | rising band-passed sweep with a low rise |
| `ui-close.wav` | `close` | panels closing | falling sweep with a short tone |
| `success.wav` | `ok` | objectives, correct answers | C5–E5–G5 bell arpeggio |
| `error.wav` | `err`, `fail` | wrong answers, blocked actions | pitch-dropping thump, low buzz, grit |
| `locked.wav` | `locked` | locked chapters | muted thunk and falling tone |
| `level-up.wav` | `level`, `levelUp` | XP level, chapter completion | C5–E5–G5–C6 bell run with shimmer |
| `badge.wav` | `badge` | new badge | inharmonic metal strike and sparkle |
| `objective.wav` | `objective` | objective revealed | two-note E5/B5 call |
| `chapter-complete.wav` | `chapterComplete` | chapter cleared | six-note bell cadence over a low pad |
| `research.wav` | `research` | notebook research | three quick glass pings |
| `step-earth-1.wav` | `step` | walking the frontier | 0.17 s muffled earth: low-passed body around 900 Hz, soft settle |
| `step-earth-2.wav` | `step` | walking the frontier | darker body around 780 Hz with a longer settle and less air |
| `step-earth-3.wav` | `step` | walking the frontier | slightly brighter body around 1 kHz with a little more air |
| `step-lab.wav` | `stepLab` | walking the lab | soft rubber sole: 120–620 Hz body, no bright tick |
| `type.wav` | `type` | dialogue typewriter | 4.2 kHz noise tick with a tiny ping |
| `whoosh.wav` | `whoosh` | scene transitions | 380 Hz → 2.4 kHz noise sweep |
| `gate.wav` | `gate` | the Frontier Gate | rising air, bell and low sweep |
| `talk.wav` | `talk` | starting a frontier conversation | two soft triangle notes |

Frontier footsteps rotate through the three earth takes at 0.42 gain; the lab
uses a softer rubber sole at 0.5 gain. Both land near -26 dBFS at the bus,
matching the old synth step rather than stomping over the music. Repeated
`click` and `type` playback adds ±6 % pitch scatter. Musical cues keep their
authored pitch.

Every step also gets a small performance: alternate feet pan about 0.14 left
and right, the pitch drifts ±3 %, and the gain moves ±12 %. That is what keeps
a long walk from turning into a metronome.

The step lands every half walk cycle, about 0.378 s, and the leg swap in
`drawPlayer()` uses the same `P.walk * 8.3` phase, so the sound and the visible
footfall stay together. A step only counts when the body actually moved:
holding a direction into a wall no longer clacks in place.

## Mixer and ducking

`js/audio.js` keeps a tiny mixing graph:

```
master ──┬── sfx (one-shots + UI)
         └── music ── musicDuck ──┬── dry
                                  └── delay ── low-pass ── master
```

The HUD gear opens **Audio & display**, with Master, Music, Effects and Shake
sliders. Slider values are 0–100 in `Save.settings` (`volMaster`, `volMusic`,
`volSfx`, `shake`) and are squared into gain inside `Sound.setVolumes()`, so
the middle of the travel sounds like the middle of the range. Preferences
apply immediately and save on release.

Spoken dialogue and tutor narration call `Sound.duckMusic(true)`, which drops
the music bed to 30 % until the voice ends; the fallback `speechSynthesis`
path ducks on `onstart` and restores on `onend`. The music scheduler starts on
boot (not on the first sound toggle) and suspends with the tab: when the page
is hidden the interval is cleared and the `AudioContext` is suspended, then
both resume on `visibilitychange`.

## Auditioning alternative steps

`tools/generate-step-audition.py` writes extra candidates to the git-ignored
`qa/steps/` at the same −19 dBFS peak as the shipped steps:

- `shipped` — the shipped soft-earth baseline, with the same three takes.
- `trail-boot` — more low body and a gritty scuff.
- `dry-leaves` — granular high crackle.
- `soft-earth` — a second pass at the muffled earth character.
- `lab-current` and `lab-heel` — the shipped soft sole against a harder heel.

Run it, then open `qa/audition.html` on the local server and press Space. The
page loops the selected style at the game's 0.38 s cadence with the same
pitch, gain and left/right variation, and switches style while running. Only
the chosen style is promoted into `assets/sfx/` and the generator.

## Measured levels

Measured from the committed files with numpy (48 kHz, full file). Peak is the
sample peak; RMS is over the whole file, so short sounds read lower. Centroid is
the energy-weighted spectral centre.

| File | Duration | Peak dBFS | RMS dBFS | Centroid |
| --- | --- | --- | --- | --- |
| `ui-click.wav` | 0.09s | -7.0 | -22.5 | 3111 Hz |
| `ui-hover.wav` | 0.07s | -16.0 | -29.0 | 3834 Hz |
| `ui-open.wav` | 0.36s | -8.0 | -21.0 | 1598 Hz |
| `ui-close.wav` | 0.30s | -9.0 | -23.3 | 2547 Hz |
| `success.wav` | 0.72s | -8.0 | -19.8 | 971 Hz |
| `error.wav` | 0.40s | -8.0 | -20.7 | 323 Hz |
| `level-up.wav` | 1.25s | -7.0 | -18.1 | 2593 Hz |
| `badge.wav` | 1.00s | -8.0 | -21.3 | 3624 Hz |
| `objective.wav` | 0.55s | -9.0 | -19.8 | 978 Hz |
| `chapter-complete.wav` | 1.90s | -7.0 | -19.1 | 1448 Hz |
| `research.wav` | 0.62s | -10.0 | -21.8 | 1298 Hz |
| `step-earth-1.wav` | 0.17s | -19.0 | -33.1 | 537 Hz |
| `step-earth-2.wav` | 0.17s | -19.0 | -33.2 | 571 Hz |
| `step-earth-3.wav` | 0.17s | -19.0 | -33.1 | 606 Hz |
| `step-lab.wav` | 0.10s | -20.0 | -30.1 | 530 Hz |
| `type.wav` | 0.05s | -18.0 | -37.7 | 12327 Hz |
| `whoosh.wav` | 0.42s | -10.0 | -23.3 | 1361 Hz |
| `gate.wav` | 1.15s | -8.0 | -20.7 | 1496 Hz |
| `talk.wav` | 0.50s | -11.0 | -21.0 | 630 Hz |
| `locked.wav` | 0.30s | -10.0 | -23.3 | 571 Hz |

No file clips: the loudest peak is -7 dBFS. The palette stays inside roughly
-20 dBFS to -7 dBFS peak so UI sounds sit under the generative music.

These are measurements, not a claim that every cue was auditioned on every
speaker. The in-game mix can still be tuned through `js/audio.js`.
