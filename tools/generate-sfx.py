#!/usr/bin/env python3
"""Generate EPOCH's UI / world sound effects.

Everything is synthesised from noise, sine partials and simple modal models -
no samples are copied from recordings. Output is 48 kHz, 16-bit mono PCM in
assets/sfx/. Run from the repository root:

    python tools/generate-sfx.py

The game loads these files when it can decode them and keeps the WebAudio
synth as a fallback, so a missing file never breaks a sound.
"""
from __future__ import annotations

import math
import os
import wave

import numpy as np
from scipy import signal

SR = 48000
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sfx")


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def timeline(dur: float) -> np.ndarray:
    return np.arange(max(1, int(SR * dur)), dtype=np.float64) / SR


def rng(seed: int) -> np.random.Generator:
    return np.random.default_rng(seed)


def env(t: np.ndarray, attack: float, decay: float) -> np.ndarray:
    """Soft attack into an exponential settle, for short contact gestures."""
    return (1.0 - np.exp(-t / max(1e-4, attack))) * np.exp(-t / max(1e-4, decay))


def fade(x: np.ndarray, attack: float = 0.002, release: float = 0.015) -> np.ndarray:
    """Short click-free in/out ramps (seconds)."""
    n = len(x)
    a = min(int(attack * SR), n // 2)
    r = min(int(release * SR), n // 2)
    if a:
        x[:a] *= np.linspace(0.0, 1.0, a) ** 0.7
    if r:
        x[-r:] *= np.linspace(1.0, 0.0, r) ** 1.4
    return x


def noise(dur: float, seed: int = 0) -> np.ndarray:
    return rng(seed).standard_normal(max(1, int(SR * dur)))


def bandpass(x: np.ndarray, lo: float, hi: float, order: int = 2) -> np.ndarray:
    nyq = SR / 2
    sos = signal.butter(order, [max(20, lo) / nyq, min(hi, nyq * 0.98) / nyq],
                        btype="band", output="sos")
    return signal.sosfilt(sos, x)


def lowpass(x: np.ndarray, cut: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, min(cut, SR / 2 * 0.98) / (SR / 2), btype="low", output="sos")
    return signal.sosfilt(sos, x)


def highpass(x: np.ndarray, cut: float, order: int = 2) -> np.ndarray:
    sos = signal.butter(order, max(10, cut) / (SR / 2), btype="high", output="sos")
    return signal.sosfilt(sos, x)


def sweep_noise(dur: float, f0: float, f1: float, width: float = 0.55,
                seed: int = 7, reverb_mix: float = 0.0) -> np.ndarray:
    """Overlap-add band-passed noise whose centre glides from f0 to f1."""
    n = int(SR * dur)
    src = noise(dur, seed) * 0.5
    win = 1024
    hop = win // 2
    out = np.zeros(n + win)
    hann = np.hanning(win)
    # filter each window around its own centre frequency
    for start in range(0, n, hop):
        centre = f0 * (f1 / f0) ** (start / max(1, n - 1))
        chunk = src[start:start + win]
        if len(chunk) < win:
            chunk = np.pad(chunk, (0, win - len(chunk)))
        lo = max(30.0, centre * (1.0 - width / 2))
        hi = min(SR / 2 * 0.95, centre * (1.0 + width / 2))
        filtered = bandpass(chunk, lo, hi, order=2)
        out[start:start + win] += filtered * hann
    out = out[:n]
    if reverb_mix:
        out = reverb(out, mix=reverb_mix)
    return fade(out, 0.01, min(0.12, dur * 0.4))


def modal(freq: float, dur: float, partials, amp=1.0, detune=0.0,
          attack=0.004, seed: int = 0) -> np.ndarray:
    """Additive struck-body tone.

    partials: list of (ratio, gain, decay_seconds). A little random detune and
    a scatter of inharmonic ratios keep it from sounding like a plain sine.
    """
    t = timeline(dur)
    out = np.zeros_like(t)
    gen = rng(seed)
    for ratio, gain, decay in partials:
        f = freq * ratio * (1.0 + detune * (gen.random() - 0.5))
        phase = gen.random() * math.tau
        env = np.exp(-t / max(0.001, decay))
        out += np.sin(math.tau * f * t + phase) * env * gain
    att = max(1, int(attack * SR))
    out[:att] *= np.linspace(0.0, 1.0, att)
    peak = np.max(np.abs(out)) or 1.0
    return out / peak * amp


def reverb(x: np.ndarray, decay: float = 0.22, mix: float = 0.18, seed: int = 3) -> np.ndarray:
    """Tiny synthetic room so one-shots sit in a space rather than a vacuum."""
    length = max(1, int(SR * 0.45))
    t = np.arange(length) / SR
    ir = rng(seed).standard_normal(length) * np.exp(-t / decay)
    ir = lowpass(ir, 5200)
    ir[:int(0.006 * SR)] = 0.0
    ir /= np.max(np.abs(ir)) or 1.0
    wet = signal.fftconvolve(x, ir)[:len(x)]
    return (1.0 - mix) * x + mix * wet


def stereo(x: np.ndarray) -> np.ndarray:
    return np.repeat(x[:, None], 2, axis=1)


def normalize(x: np.ndarray, peak_db: float = -6.0) -> np.ndarray:
    peak = np.max(np.abs(x)) or 1.0
    return x / peak * (10 ** (peak_db / 20.0))


def write(name: str, x: np.ndarray, peak_db: float = -6.0) -> None:
    x = normalize(np.nan_to_num(x), peak_db)
    data = np.clip(x, -1.0, 1.0)
    pcm = (data * 32767.0).astype("<i2")
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name:20s} {len(x) / SR:5.2f}s  {os.path.getsize(path) / 1024:6.1f} KB")


# --------------------------------------------------------------------------
# voices
# --------------------------------------------------------------------------
def ui_click() -> np.ndarray:
    t = timeline(0.085)
    body = modal(880, 0.085, [(1, 0.7, 0.018), (2.34, 0.5, 0.012), (4.1, 0.22, 0.007)],
                 amp=0.8, seed=11)
    tick = highpass(noise(0.012, 12), 3200) * np.exp(-t[: int(0.012 * SR)] / 0.0025) * 0.5
    out = np.zeros_like(t)
    out[: len(body)] += body
    out[: len(tick)] += tick
    return fade(out, 0.0008, 0.02)


def ui_hover() -> np.ndarray:
    t = timeline(0.07)
    tone = np.sin(math.tau * 1580 * t) * np.exp(-t / 0.018) * 0.5
    air = bandpass(noise(0.07, 13), 2200, 6200) * np.exp(-t / 0.012) * 0.18
    return fade(tone + air, 0.003, 0.02)


def ui_open() -> np.ndarray:
    sweep = sweep_noise(0.36, 520, 3600, 0.75, seed=21, reverb_mix=0.16) * 0.85
    t = timeline(0.36)
    rise = np.sin(math.tau * (240 * t + 210 * t * t)) * np.exp(-t / 0.22) * 0.16
    return fade(sweep + rise, 0.012, 0.09)


def ui_close() -> np.ndarray:
    sweep = sweep_noise(0.3, 3000, 420, 0.7, seed=22, reverb_mix=0.14) * 0.8
    t = timeline(0.3)
    fall = np.sin(math.tau * (700 - 420 * t)) * np.exp(-t / 0.17) * 0.13
    return fade(sweep + fall, 0.008, 0.08)


def success() -> np.ndarray:
    notes = [523.25, 659.25, 783.99]
    out = np.zeros(int(SR * 0.72))
    for i, f in enumerate(notes):
        tone = modal(f, 0.45, [(1, 0.7, 0.32), (2.01, 0.26, 0.15), (3.0, 0.12, 0.08)],
                     amp=0.36, seed=40 + i)
        at = int(i * 0.062 * SR)
        out[at:at + len(tone)] += tone[: len(out) - at]
    return fade(reverb(out, 0.26, 0.2), 0.004, 0.12)


def error() -> np.ndarray:
    t = timeline(0.4)
    thump = np.sin(math.tau * (150 - 45 * t) * t) * np.exp(-t / 0.11) * 0.6
    buzz = lowpass(signal.square(math.tau * 110 * t), 420) * np.exp(-t / 0.09) * 0.12
    grit = lowpass(noise(0.4, 31), 900) * np.exp(-t / 0.05) * 0.12
    return fade(thump + buzz + grit, 0.002, 0.08)


def level_up() -> np.ndarray:
    notes = [523.25, 659.25, 783.99, 1046.5]
    out = np.zeros(int(SR * 1.25))
    for i, f in enumerate(notes):
        bell = modal(f, 0.95, [(1, 0.6, 0.7), (2.0, 0.24, 0.35), (3.01, 0.1, 0.18),
                               (4.98, 0.05, 0.09)], amp=0.34, seed=60 + i)
        at = int(i * 0.085 * SR)
        out[at:at + len(bell)] += bell[: len(out) - at]
    t = timeline(1.25)
    shimmer = highpass(noise(1.25, 61), 5200) * np.exp(-t / 0.5) * 0.05
    out += shimmer
    return fade(reverb(out, 0.4, 0.25), 0.005, 0.2)


def badge() -> np.ndarray:
    t = timeline(1.0)
    metal = modal(784, 1.0, [(1, 0.5, 0.55), (2.76, 0.28, 0.32), (5.4, 0.14, 0.16),
                             (8.9, 0.07, 0.09)], amp=0.5, detune=0.0015, seed=70)
    sparkle = bandpass(noise(1.0, 71), 4000, 9000) * np.exp(-t / 0.12) * 0.12
    return fade(reverb(metal + sparkle, 0.45, 0.28), 0.002, 0.16)


def objective() -> np.ndarray:
    t = timeline(0.55)
    a = modal(659.25, 0.55, [(1, 0.7, 0.22), (2, 0.2, 0.1)], amp=0.4, seed=80)
    b = modal(987.77, 0.5, [(1, 0.6, 0.3), (2.01, 0.18, 0.12)], amp=0.3, seed=81)
    out = np.zeros_like(t)
    out[: len(a)] += a
    at = int(0.09 * SR)
    out[at:at + len(b)] += b[: len(out) - at]
    return fade(reverb(out, 0.3, 0.2), 0.003, 0.1)


def chapter_complete() -> np.ndarray:
    notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
    out = np.zeros(int(SR * 1.9))
    for i, f in enumerate(notes):
        bell = modal(f, 1.6, [(1, 0.55, 1.05), (2.0, 0.2, 0.5), (3.0, 0.09, 0.25)],
                     amp=0.27, seed=90 + i)
        at = int(i * 0.075 * SR)
        out[at:at + len(bell)] += bell[: len(out) - at]
    t = timeline(1.9)
    pad = (np.sin(math.tau * 261.63 * t) + np.sin(math.tau * 392.0 * t) * 0.6) * np.exp(-t / 0.8) * 0.06
    return fade(reverb(out + pad, 0.5, 0.3), 0.006, 0.3)


def research() -> np.ndarray:
    notes = [740, 988, 1480]
    out = np.zeros(int(SR * 0.62))
    for i, f in enumerate(notes):
        ping = modal(f, 0.5, [(1, 0.7, 0.22), (2.4, 0.15, 0.1)], amp=0.25, seed=100 + i)
        at = int(i * 0.045 * SR)
        out[at:at + len(ping)] += ping[: len(out) - at]
    return fade(reverb(out, 0.28, 0.22), 0.004, 0.09)


def step_earth(seed: int = 600, cutoff: float = 900.0,
               decay: float = 0.058, air_amt: float = 0.05) -> np.ndarray:
    """A soft footstep on earth: muffled body, almost no top end.

    A pure sine under a step reads as a drum; a long bright tail overlaps the
    next step and turns into a hiss. This is one 0.17 s noise gesture: a
    low-passed body with a gentle settle, a little mid weight, and only a
    whisper of air above 1.2 kHz.
    """
    dur = 0.17
    t = timeline(dur)
    body = lowpass(noise(dur, seed), cutoff, order=3) * env(t, 0.006, decay)
    muff = bandpass(noise(dur, seed + 1), 220, 950, order=2) * env(t, 0.005, 0.04) * 0.5
    air = bandpass(noise(dur, seed + 2), 1200, 3200, order=2) * env(t, 0.006, 0.02) * air_amt
    return fade(body + muff + air, 0.004, 0.05)


def step_lab(seed: int = 700) -> np.ndarray:
    """A soft rubber sole on a hard lab floor: low body, no bright tick."""
    dur = 0.10
    t = timeline(dur)
    body = bandpass(noise(dur, seed), 120, 620, order=2) * env(t, 0.002, 0.03)
    sole = bandpass(noise(dur, seed + 1), 500, 1800, order=2) * env(t, 0.002, 0.014) * 0.2
    return fade(reverb(body + sole, 0.06, 0.06, seed=seed + 2), 0.002, 0.03)


def type_tick() -> np.ndarray:
    t = timeline(0.05)
    tick = highpass(noise(0.05, 120), 4200) * np.exp(-t / 0.0045)
    ping = np.sin(math.tau * 1820 * t) * np.exp(-t / 0.01) * 0.25
    return fade(tick * 0.55 + ping, 0.0005, 0.014)


def whoosh() -> np.ndarray:
    return sweep_noise(0.42, 380, 2400, 0.9, seed=130, reverb_mix=0.12) * 0.8


def gate_open() -> np.ndarray:
    t = timeline(1.15)
    sweep = np.sin(math.tau * (220 * t + 320 * t * t)) * np.exp(-t / 0.75) * 0.28
    air = sweep_noise(1.15, 700, 3200, 0.6, seed=140, reverb_mix=0.2) * 0.5
    bell = modal(880, 1.15, [(1, 0.5, 0.6), (2.0, 0.2, 0.3), (3.0, 0.08, 0.15)],
                 amp=0.18, seed=141)
    out = np.zeros_like(t)
    for layer in (sweep, air, bell):
        out[: len(layer)] += layer
    return fade(reverb(out, 0.45, 0.26), 0.01, 0.22)


def npc_talk() -> np.ndarray:
    t = timeline(0.5)
    a = modal(440, 0.5, [(1, 0.6, 0.16), (2.01, 0.18, 0.08)], amp=0.25, seed=150)
    b = modal(587.33, 0.5, [(1, 0.55, 0.2), (2.0, 0.15, 0.09)], amp=0.22, seed=151)
    out = np.zeros_like(t)
    out[: len(a)] += a
    at = int(0.1 * SR)
    out[at:at + len(b)] += b[: len(out) - at]
    return fade(reverb(out, 0.24, 0.18), 0.004, 0.08)


def locked() -> np.ndarray:
    t = timeline(0.3)
    thunk = lowpass(noise(0.3, 160), 420) * np.exp(-t / 0.05) * 0.5
    tone = np.sin(math.tau * (180 - 40 * t) * t) * np.exp(-t / 0.08) * 0.3
    return fade(thunk + tone, 0.001, 0.07)


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    sounds = {
        "ui-click": (ui_click(), -7.0),
        "ui-hover": (ui_hover(), -16.0),
        "ui-open": (ui_open(), -8.0),
        "ui-close": (ui_close(), -9.0),
        "success": (success(), -8.0),
        "error": (error(), -8.0),
        "level-up": (level_up(), -7.0),
        "badge": (badge(), -8.0),
        "objective": (objective(), -9.0),
        "chapter-complete": (chapter_complete(), -7.0),
        "research": (research(), -10.0),
        "step-earth-1": (step_earth(600, 900.0, 0.058, 0.05), -19.0),
        "step-earth-2": (step_earth(610, 780.0, 0.066, 0.03), -19.0),
        "step-earth-3": (step_earth(620, 1050.0, 0.050, 0.08), -19.0),
        "step-lab": (step_lab(), -20.0),
        "type": (type_tick(), -18.0),
        "whoosh": (whoosh(), -10.0),
        "gate": (gate_open(), -8.0),
        "talk": (npc_talk(), -11.0),
        "locked": (locked(), -10.0),
    }
    for name, (data, peak) in sounds.items():
        write(name, data, peak)


if __name__ == "__main__":
    main()
