#!/usr/bin/env python3
"""Generate alternative footstep styles for a listening A/B.

The shipped steps in assets/sfx/ are the baseline. This script writes extra
candidates into qa/steps/ (git-ignored) so the walk can be compared by ear
without committing a palette nobody chose yet. All output is 48 kHz, 16-bit
mono PCM at -19 dBFS peak, matching the shipped grass steps.

Run from the repository root:

    python tools/generate-step-audition.py
"""
from __future__ import annotations

import importlib.util
import os
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("gen", os.path.join(HERE, "generate-sfx.py"))
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)

SR = gen.SR
OUT = os.path.join(HERE, "..", "qa", "steps")


def env(n: int, attack: float, decay: float) -> np.ndarray:
    t = np.arange(n) / SR
    return (1.0 - np.exp(-t / max(1e-4, attack))) * np.exp(-t / max(1e-4, decay))


def grain_crackle(dur: float, seed: int, count: int, lo: float, hi: float,
                  amp: float = 1.0, spread: float = 0.08) -> np.ndarray:
    """A scatter of tiny filtered noise grains, like dry leaves underfoot."""
    out = np.zeros(int(SR * dur))
    g = np.random.default_rng(seed)
    for i in range(count):
        at = g.uniform(0.0, spread)
        glen = g.uniform(0.004, 0.013)
        start = int(at * SR)
        n = int(glen * SR)
        if start + n >= len(out):
            continue
        gr = gen.bandpass(gen.noise(glen, seed + i * 7 + 1), lo, hi, order=2)
        gr *= env(n, 0.0008, glen * 0.34)
        out[start:start + n] += gr * amp * g.uniform(0.35, 1.0)
    return out


def trail_boot(seed: int = 400) -> np.ndarray:
    """Crisp trail boot: a soft low body, a gritty scuff and a little heel."""
    dur = 0.14
    t = gen.timeline(dur)
    body = gen.bandpass(gen.noise(dur, seed), 100, 560, order=2) * env(len(t), 0.0025, 0.05)
    scuff = gen.bandpass(gen.noise(dur, seed + 1), 380, 2400, order=2) * env(len(t), 0.003, 0.028)
    grit = gen.highpass(gen.noise(dur, seed + 2), 2800, order=2) * env(len(t), 0.002, 0.012) * 0.10
    heel = gen.bandpass(gen.noise(dur, seed + 3), 70, 200, order=2) * env(len(t), 0.002, 0.032) * 0.55
    out = body * 0.85 + scuff * 0.55 + grit + heel
    return gen.fade(gen.reverb(out, 0.07, 0.06, seed=seed + 4), 0.002, 0.035)


def dry_leaves(seed: int = 500) -> np.ndarray:
    """Dry leaves and twigs: granular crackle over a quiet soft body."""
    dur = 0.16
    t = gen.timeline(dur)
    body = gen.lowpass(gen.noise(dur, seed), 900, order=2) * env(len(t), 0.004, 0.03) * 0.34
    mid = gen.bandpass(gen.noise(dur, seed + 1), 600, 1900, order=2) * env(len(t), 0.004, 0.024) * 0.16
    crack = grain_crackle(dur, seed + 2, 13, 1800, 8000, amp=1.0, spread=0.085)
    return gen.fade(body + mid + crack * 0.55, 0.003, 0.045)


def soft_earth(seed: int = 600) -> np.ndarray:
    """Muffled soft earth: almost no top end, a longer gentle settle."""
    dur = 0.17
    t = gen.timeline(dur)
    body = gen.lowpass(gen.noise(dur, seed), 900, order=3) * env(len(t), 0.006, 0.058)
    muff = gen.bandpass(gen.noise(dur, seed + 1), 220, 950, order=2) * env(len(t), 0.005, 0.04) * 0.5
    air = gen.bandpass(gen.noise(dur, seed + 2), 1200, 3200, order=2) * env(len(t), 0.006, 0.02) * 0.05
    return gen.fade(body + muff + air, 0.004, 0.05)


def lab_soft(seed: int = 700) -> np.ndarray:
    """A softer lab sole: low rubber body, no bright tick."""
    dur = 0.10
    t = gen.timeline(dur)
    body = gen.bandpass(gen.noise(dur, seed), 120, 620, order=2) * env(len(t), 0.002, 0.03)
    sole = gen.bandpass(gen.noise(dur, seed + 1), 500, 1800, order=2) * env(len(t), 0.002, 0.014) * 0.2
    return gen.fade(gen.reverb(body + sole, 0.06, 0.06, seed=seed + 2), 0.002, 0.03)


def lab_heel(seed: int = 800) -> np.ndarray:
    """A harder lab heel: a short knock with a small bright edge."""
    dur = 0.09
    t = gen.timeline(dur)
    body = gen.bandpass(gen.noise(dur, seed), 160, 1200, order=2) * env(len(t), 0.0015, 0.018)
    edge = gen.highpass(gen.noise(dur, seed + 1), 3000, order=2) * env(len(t), 0.001, 0.005) * 0.16
    return gen.fade(gen.reverb(body + edge, 0.07, 0.08, seed=seed + 2), 0.001, 0.028)


def write(name: str, x: np.ndarray, peak_db: float = -19.0) -> None:
    x = gen.normalize(np.nan_to_num(x), peak_db)
    pcm = (np.clip(x, -1.0, 1.0) * 32767.0).astype("<i2")
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name:18s} {len(x) / SR:5.2f}s  {os.path.getsize(path) / 1024:6.1f} KB")


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    # Take 1 of grass-soft is the shipped baseline, with the same parameters
    # as assets/sfx/step-grass-1/2/3 so the A/B compares like with like.
    grass = [
        gen.step_grass(200, 2000.0, 0.038, 0.22),
        gen.step_grass(210, 1500.0, 0.048, 0.16),
        gen.step_grass(220, 2600.0, 0.030, 0.30),
    ]
    for take, data in enumerate(grass, start=1):
        write(f"grass-soft-{take}", data)

    styles = {
        "trail-boot": trail_boot,
        "dry-leaves": dry_leaves,
        "soft-earth": soft_earth,
    }
    for name, fn in styles.items():
        for take, seed in enumerate((400, 410, 420), start=1):
            write(f"{name}-{take}", fn(seed + take * 10))
    write("lab-current", gen.step_lab())
    write("lab-soft", lab_soft())
    write("lab-heel", lab_heel())


if __name__ == "__main__":
    main()
