"""
DAYLEN — The Next Evolution · original score & sound design (procedural, no samples).

Every sound is synthesized here from oscillators, modal resonators, filtered noise and
envelopes, so the result is fully original and owned by Lixi Development (see
audio/LICENSE-AUDIO.md). All cues are read from src/evolution/timeline.json — the same
file the picture uses — so music and image stay frame-accurate.

    python3 audio/evolution.py   ->  public/audio/evolution-score.wav
                                     public/audio/evolution-teaser.wav
                                     audio/stems/evolution-{music,sfx}.wav
"""
import json
import pathlib
import numpy as np
from scipy import signal
from scipy.io import wavfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
TL = json.loads((ROOT / "src" / "evolution" / "timeline.json").read_text())
C = TL["cues"]
SR = 48000
DUR = float(TL["duration"])
N = int(SR * DUR)
BEAT = 60.0 / TL["bpm"]  # 0.5 s
BAR = BEAT * 4
rng = np.random.default_rng(45_2026)

music = np.zeros((2, N))
drums = np.zeros((2, N))
sfx = np.zeros((2, N))
send = np.zeros((2, N))      # long hall
send_s = np.zeros((2, N))    # short room


# ------------------------------------------------------------------ utilities
def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tax(d):
    return np.arange(int(d * SR)) / SR


def noise(n):
    return rng.standard_normal(n)


def lp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, min(fc, SR * 0.45), "low", fs=SR, output="sos"), x)


def hp(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, min(hi, SR * 0.45)], "band", fs=SR, output="sos"), x)


def sweep_lp(x, f0, f1, block=256, curve=1.0):
    n = len(x)
    out = np.zeros(n)
    zi = None
    for b in range(0, n, block):
        t = (b / max(1, n - 1)) ** curve
        fc = f0 * (f1 / f0) ** t
        sos = signal.butter(2, min(fc, SR * 0.45), "low", fs=SR, output="sos")
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        out[b:b + block], zi = signal.sosfilt(sos, x[b:b + block], zi=zi)
    return out


def pan(sig, p):
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return np.vstack([sig * np.cos(a), sig * np.sin(a)])


def place(bus, sig, t0, gain=1.0, verb=0.0, room=0.0):
    if sig.ndim == 1:
        sig = np.vstack([sig, sig])
    i0 = int(round(t0 * SR))
    if i0 >= N:
        return
    j0 = max(0, -i0)
    i0 = max(0, i0)
    n = min(sig.shape[1] - j0, N - i0)
    if n <= 0:
        return
    seg = sig[:, j0:j0 + n] * gain
    bus[:, i0:i0 + n] += seg
    if verb:
        send[:, i0:i0 + n] += seg * verb
    if room:
        send_s[:, i0:i0 + n] += seg * room


def adsr(n, a, d, s, r):
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    env = np.full(n, s, dtype=float)
    a = min(a, n)
    env[:a] = np.linspace(0, 1, a, endpoint=False) if a else env[:a]
    dd = min(d, n - a)
    env[a:a + dd] = np.linspace(1, s, dd, endpoint=False) if dd else env[a:a + dd]
    if r:
        rr = min(r, n)
        env[n - rr:] *= np.linspace(1, 0, rr)
    return env


def saw(freq, n, ph=0.0):
    """Band-limited saw (PolyBLEP); freq may be an array."""
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    dt = f / SR
    phase = (ph + np.cumsum(dt)) % 1.0
    y = 2 * phase - 1
    m = phase < dt
    tt = phase[m] / dt[m]
    y[m] -= tt + tt - tt * tt - 1
    m = phase > 1 - dt
    tt = (phase[m] - 1) / dt[m]
    y[m] -= tt * tt + tt + tt + 1
    return y


def sine(freq, n, ph=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    return np.sin(2 * np.pi * np.cumsum(f) / SR + ph)


# ------------------------------------------------------------------ instruments
def glass(freq, dur=1.6, bright=1.0, decay=1.0):
    """Crystal/glass strike: modal resonator with inharmonic glass partials."""
    t = tax(dur)
    ratios = [1.0, 2.32, 4.25, 6.63, 9.38]
    amps = [1.0, 0.55, 0.32, 0.18 * bright, 0.1 * bright]
    decs = [3.2, 5.0, 8.0, 12.0, 18.0]
    s = np.zeros_like(t)
    for r, a, d in zip(ratios, amps, decs):
        s += a * np.sin(2 * np.pi * freq * r * t + rng.uniform(0, 6)) * np.exp(-t * d / decay)
    strike = hp(noise(len(t)), 5000) * np.exp(-t * 400) * 0.25 * bright
    return (s + strike) * np.minimum(1, t * 3000)


def bell(freq, dur=3.0, bright=1.0):
    t = tax(dur)
    mod = np.sin(2 * np.pi * freq * 3.5 * t) * 2.0 * bright * np.exp(-t * 3)
    s = np.sin(2 * np.pi * freq * t + mod)
    s += 0.3 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 2.4)
    return s * np.exp(-t * 1.3) * np.minimum(1, t * 500)


def shatter(dur=2.2, gain=1.0, density=60):
    """Glass burst: a cloud of tiny crystal strikes + bright noise."""
    out = np.zeros((2, int(dur * SR)))
    for i in range(density):
        t0 = (rng.random() ** 2.2) * dur * 0.7
        f = rng.uniform(2200, 7800)
        g = glass(f, 0.35, 1.2, 0.5) * (0.12 + rng.random() * 0.22) * np.exp(-t0 * 2.2)
        p = rng.uniform(-0.9, 0.9)
        i0 = int(t0 * SR)
        st = pan(g, p)
        n = min(st.shape[1], out.shape[1] - i0)
        out[:, i0:i0 + n] += st[:, :n]
    t = tax(dur)
    burst = hp(noise(len(t)), 3500) * np.exp(-t * 9) * 0.35
    return (out + np.vstack([burst, burst * 0.9])) * gain


def boom(gain=1.0, dur=4.0, f0=34):
    t = tax(dur)
    f = f0 + 85 * np.exp(-t * 10)
    b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.25)
    body = lp(np.tanh(3 * saw(midi(26), len(t))) * np.exp(-t * 3.2), 420) * 0.28
    crack = lp(noise(len(t)), 3000) * np.exp(-t * 11) * 0.5
    return np.tanh((b * 1.25 + body + crack) * 1.25) * gain


def braam(notes, dur=2.6, gain=1.0):
    n = int(dur * SR)
    t = tax(dur)
    s = np.zeros(n)
    for m in notes:
        for d in (-0.12, 0.0, 0.11):
            s += saw(midi(m + d), n, rng.random())
    s = sweep_lp(s, 2400, 300, curve=0.6)
    s = np.tanh(s * 0.6)
    return s * np.exp(-t * 0.9) * np.minimum(1, t * 60) * gain * 0.2


def pad(notes, dur, cut=(700, 2200), attack=0.8, release=1.2, voices=7, detune=0.16, width=0.85):
    n = int(dur * SR)
    L = np.zeros(n)
    R = np.zeros(n)
    for m in notes:
        for v in range(voices):
            dt = (v - (voices - 1) / 2) / ((voices - 1) / 2) * detune
            s = saw(midi(m + dt), n, rng.random())
            p = (v / (voices - 1) * 2 - 1) * width
            a = (p + 1) * np.pi / 4
            L += s * np.cos(a)
            R += s * np.sin(a)
    env = adsr(n, attack, 0.4, 0.85, release)
    L = sweep_lp(L, cut[0], cut[1]) * env
    R = sweep_lp(R, cut[0], cut[1]) * env
    return np.vstack([L, R]) / (voices * len(notes)) * 2.2


def pluck(m, dur=0.3, bright=3800):
    n = int(dur * SR)
    s = saw(midi(m), n) * 0.6 + saw(midi(m) * 1.004, n) * 0.4
    s = sweep_lp(s, bright, 380)
    return s * adsr(n, 0.002, 0.16, 0.0, 0.08)


def sub(m, dur, gain=1.0):
    n = int(dur * SR)
    s = sine(midi(m), n) + 0.25 * np.tanh(2 * sine(midi(m), n))
    return s * adsr(n, 0.008, 0.1, 0.9, 0.08) * gain


def kick(gain=1.0, punch=1.0):
    t = tax(0.6)
    f = 42 + 120 * np.exp(-t * 30) * punch
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5.8)
    click = hp(noise(len(t)), 3000) * np.exp(-t * 200) * 0.3
    return np.tanh((body + click) * 1.7) * gain


def snare(gain=1.0):
    t = tax(0.5)
    tone = sine(190 * (1 + 0.3 * np.exp(-t * 40)), len(t)) * np.exp(-t * 18) * 0.6
    nz = bp(noise(len(t)), 1200, 8000) * (np.exp(-t * 16) + 0.25 * np.exp(-t * 5))
    return np.tanh((tone + nz * 0.8) * 1.4) * gain * 0.6


def hat(open_=False, gain=1.0):
    t = tax(0.3 if open_ else 0.06)
    x = hp(noise(len(t)), 8000)
    return x * np.exp(-t * (10 if open_ else 75)) * 0.3 * gain


def whoosh(dur=1.0, gain=1.0, p0=-0.8, p1=0.8, f0=250, f1=4200):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = noise(n)
    out = np.zeros(n)
    zi = None
    for b in range(0, n, 256):
        fc = f0 * (f1 / f0) ** np.sin(np.pi / 2 * t[b])
        sos = signal.butter(2, [fc, min(fc * 3.2, SR * 0.45)], "band", fs=SR, output="sos")
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        out[b:b + 256], zi = signal.sosfilt(sos, x[b:b + 256], zi=zi)
    env = np.sin(np.pi * t) ** 1.8
    return pan(out * env * gain, p0 + (p1 - p0) * t)


def riser(dur=2.0, gain=1.0, f0=300, f1=9000):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = sweep_lp(noise(n), f0, f1) * t ** 2.4
    tone = lp(saw(110 * 2 ** (2.6 * t), n) * t ** 3 * 0.22, 3200)
    s = x * 0.55 + tone
    return np.vstack([s, np.roll(s, 220)]) * gain


def reverse_swell(dur=1.2, gain=1.0, f=2000):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = hp(noise(n), f) * np.exp(-(1 - t) * 5) * t
    return np.vstack([x, np.roll(x, 300)]) * gain


def ui_tap(gain=1.0):
    """A precise, physical-feeling tap: tiny transient + damped 3 kHz body."""
    t = tax(0.07)
    s = sine(3100, len(t)) * np.exp(-t * 160) * 0.5 + bp(noise(len(t)), 2000, 9000) * np.exp(-t * 500) * 0.5
    return s * gain


def key_click(gain=1.0):
    t = tax(0.05)
    return (bp(noise(len(t)), 2500, 7000) * np.exp(-t * 260) + sine(1800, len(t)) * np.exp(-t * 300) * 0.3) * gain


def thock(freq=420, gain=1.0):
    """Soft landing of a glass tile: low knock + short crystal tail."""
    t = tax(0.4)
    s = sine(freq * (1 + 0.5 * np.exp(-t * 60)), len(t)) * np.exp(-t * 22)
    s += glass(freq * 4.1, 0.4, 0.6, 0.35)[: len(t)] * 0.25
    return s * gain


def shimmer(dur=1.4, gain=1.0, base=2400):
    """Light sweep: airy rising noise band + scattered glass partials."""
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = np.zeros(n)
    zi = None
    nz = noise(n)
    for b in range(0, n, 256):
        fc = base * (1 + 2.5 * t[b])
        sos = signal.butter(2, [fc, min(fc * 1.8, SR * 0.45)], "band", fs=SR, output="sos")
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        x[b:b + 256], zi = signal.sosfilt(sos, nz[b:b + 256], zi=zi)
    x *= np.sin(np.pi * t) ** 2
    return pan(x * gain, -0.6 + 1.2 * t)


# ------------------------------------------------------------------ harmony (D minor)
PROG = [  # (bass, chord) one bar each: i – VI – III – VII
    (38, [62, 65, 69, 74]),   # Dm
    (34, [62, 65, 70, 74]),   # Bb
    (41, [60, 65, 69, 72]),   # F
    (36, [60, 64, 67, 72]),   # C
]


def bar_chord(t):
    return PROG[int((t + 1e-6) // BAR) % 4]


def arp(t0, t1, gain=1.0, bright=3600, step=BEAT / 4):
    t = t0
    i = 0
    while t < t1 - 1e-6:
        b, ch = bar_chord(t)
        notes = ch + [ch[1] + 12]
        m = notes[[0, 2, 1, 3, 4, 2, 1, 3][i % 8]]
        p = -0.45 if i % 2 else 0.45
        place(music, pan(pluck(m, 0.28, bright), p), t, 0.11 * gain, verb=0.25)
        place(music, pan(pluck(m, 0.28, bright * 0.6), -p), t + BEAT * 0.75, 0.04 * gain, verb=0.3)  # ping-pong echo
        t += step
        i += 1


def bassline(t0, t1, gain=1.0, eighths=True):
    t = t0
    while t < t1 - 1e-6:
        b, _ = bar_chord(t)
        if eighths:
            for k in range(8):
                tt = t + k * BEAT / 2
                if tt >= t1:
                    break
                place(music, sub(b, BEAT / 2 * 0.9, 0.9 if k % 2 == 0 else 0.6), tt, 0.3 * gain)
        else:
            place(music, sub(b, BAR * 0.98), t, 0.32 * gain)
        t += BAR


def pads(t0, t1, gain=1.0, cut=(700, 2000), octave=0):
    t = t0
    while t < t1 - 1e-6:
        _, ch = bar_chord(t)
        d = min(BAR, t1 - t)
        place(music, pad([m + octave for m in ch], d + 0.6, cut, attack=0.25, release=0.6), t, 0.32 * gain, verb=0.45)
        t += BAR


def beat(t0, t1, gain=1.0, half=False, hats=True, snare_on=True):
    t = t0
    i = 0
    while t < t1 - 1e-6:
        pos = i % 8  # eighths within a bar
        if half:
            if pos in (0, 5):
                place(drums, kick(1.0), t, 0.75 * gain)
            if pos == 4 and snare_on:
                place(drums, snare(), t, 0.7 * gain, room=0.35)
        else:
            if pos % 2 == 0:
                place(drums, kick(1.0), t, 0.72 * gain)
            if pos in (2, 6) and snare_on:
                place(drums, snare(), t, 0.62 * gain, room=0.3)
        if hats:
            place(drums, pan(hat(), 0.25), t + BEAT / 4, 0.42 * gain)
            place(drums, pan(hat(open_=pos % 4 == 3), -0.2), t, (0.3 if pos % 4 == 3 else 0.2) * gain)
        t += BEAT / 2
        i += 1


# ================================================================== 01 THE AWAKENING (0–4)
place(music, pan(lp(sine(midi(26), int(2.8 * SR)) * np.linspace(0, 1, int(2.8 * SR)) ** 0.7, 120), 0), 0.0, 0.28)
place(sfx, pan(glass(midi(98), 2.0, 0.6, 1.4), -0.3), C["thread"], 0.07, verb=0.9)
# the thread: a thin rising sizzle that follows the light down the corridor
n = int(1.0 * SR)
tt = np.linspace(0, 1, n)
thread = bp(noise(n), 4000, 9000) * tt ** 1.5 * np.exp(-((tt - 0.85) ** 2) / 0.05)
place(sfx, pan(thread, 0), C["thread"] + 0.05, 0.12, verb=0.4)
place(sfx, whoosh(0.9, 0.5, -0.2, 0.3, 400, 6000), C["passThrough"] - 0.6, 1.0)
place(sfx, pan(glass(midi(86), 2.5, 1.2, 1.2), 0), C["passThrough"], 0.2, verb=0.8)  # through the crystal
place(sfx, pan(glass(midi(93), 2.5, 1.0, 1.2), 0.3), C["passThrough"] + 0.012, 0.1, verb=0.8)
place(music, pad([62, 69, 74, 76], 1.6, (500, 1600), attack=0.5, release=0.4), C["lixi"] - 0.1, 0.32, verb=0.6)
place(sfx, pan(bell(midi(74), 2.0, 0.6), -0.2), C["lixi"], 0.1, verb=0.9)
place(sfx, pan(bell(midi(81), 2.0, 0.5), 0.2), C["presents"], 0.07, verb=0.9)
place(sfx, reverse_swell(1.0, 0.6, 1200), C["silence"] - 1.0, 1.0)
# controlled silence 2.80 → 3.00, then the IMPACT
place(sfx, boom(1.0, 4.0), C["impact"], 0.95, verb=0.35)
place(sfx, shatter(2.4, 0.9, 70), C["impact"], 1.0, verb=0.4)
place(music, pan(braam([38, 45, 50], 2.4), 0), C["impact"], 0.85, verb=0.4)

# ================================================================== 02 THE EVOLUTION (3.7–9)
for i, f in enumerate([1180, 1490, 1760, 2210]):   # glass sheets arriving
    place(sfx, pan(glass(f, 1.2, 0.8, 0.8), [-0.6, 0.6, -0.3, 0.3][i]), 3.78 + i * 0.07 + 0.55, 0.09, verb=0.5)
place(music, pad([50, 57, 62, 65], 5.4, (350, 1600), attack=1.4, release=1.0), 3.7, 0.36, verb=0.5)
bassline(4.0, 8.5, 0.6, eighths=False)
arp(4.5, 8.5, 0.55, 2400)
for t, m in ((4.15, 86), (4.35, 90), (4.9, 93), (5.15, 98)):   # strokes lighting up
    place(sfx, pan(glass(midi(m), 1.4, 0.5, 1.0), 0), t, 0.05, verb=0.7)
place(sfx, riser(0.75, 0.35, 500, 7000), CUE_FUSE := C["evoFuse"], 1.0)
place(sfx, boom(0.45, 2.5, 40), C["evoLock"], 0.6, verb=0.4)
for m, d in ((74, 0), (81, 0.02), (86, 0.04)):
    place(sfx, pan(bell(midi(m), 3.0, 0.6), 0), C["evoLock"] + d, 0.09, verb=0.9)
place(music, pad([50, 57, 62, 66, 69], 1.6, (600, 2600), attack=0.05, release=0.8), C["evoLock"], 0.3, verb=0.6)
place(sfx, reverse_swell(0.55, 0.9, 900), C["drums"] - 0.55, 1.0)
place(sfx, whoosh(0.5, 0.45, 0.4, -0.4, 300, 2500), 8.55, 1.0)

# ================================================================== 03 ORBIT (9–17)
beat(9.0, 17.0, 1.0)
bassline(9.0, 17.0, 1.0)
pads(9.0, 17.0, 0.8)
arp(9.0, 17.0, 0.8)
place(sfx, whoosh(1.0, 0.85, -0.1, 0.1, 200, 5000), C["ringThrough"] - 0.55, 1.0)       # through the ring
place(sfx, whoosh(0.8, 0.6, 0.9, -0.9, 400, 7000), 10.45, 1.0)                          # whip turn
for i, t in enumerate(C["arcs"]):                                                     # plans lock on
    place(sfx, pan(glass(midi(81 + [0, 3, 5, 7, 10, 12][i]), 1.0, 0.7, 0.6), [-0.5, 0.5, -0.3, 0.3, -0.1, 0.1][i]), t, 0.11, verb=0.5)
    place(sfx, ui_tap(0.6), t, 0.12)
place(sfx, pan(bell(midi(93), 1.6, 0.5), 0.2), C["nowDot"], 0.08, verb=0.7)
place(sfx, reverse_swell(0.4, 0.7, 2500), C["matchCut"] - 0.4, 1.0)
place(sfx, pan(glass(midi(86), 1.8, 1.0, 0.9), 0), C["matchCut"], 0.16, verb=0.7)
for i in range(5):
    place(sfx, ui_tap(0.35), C["orbitRows"] + i * 0.125, 0.1)
# scene titles: a soft shimmer as the neon rule draws
for key in ("orbitLabel", "livingLabel", "winLabel", "replayLabel"):
    place(sfx, shimmer(0.9, 0.2, 2600), C[key] - 0.05, 0.45, verb=0.6)
place(sfx, whoosh(0.45, 0.25, -0.2, 0.2, 400, 2600), 23.05, 0.7)                     # events lift off the screen

# ================================================================== 04 LIVING UI (17–23)
beat(17.0, 23.0, 0.55, half=True, hats=True)
bassline(17.0, 23.0, 0.7, eighths=False)
pads(17.0, 23.0, 1.0, cut=(500, 1500))
arp(17.0, 23.0, 0.45, 2000, step=BEAT / 2)
for i, t in enumerate(C["phases"]):
    place(sfx, shimmer(1.3, 0.25, 1800 + i * 500), t - 0.35, 1.0, verb=0.6)
    place(sfx, pan(glass(midi([86, 88, 84, 81][i]), 1.8, 0.6, 1.1), [-0.4, 0.2, 0.5, -0.2][i]), t, 0.09, verb=0.8)

# ================================================================== 05 OPEN WINDOWS (23–30)
beat(23.0, 30.0, 0.9)
bassline(23.0, 30.0, 0.9)
pads(23.0, 30.0, 0.7, cut=(600, 1800))
for i, t in enumerate(C["blocks"]):
    place(sfx, pan(thock(300 + i * 40, 1.0), [-0.4, 0.4, -0.2, 0.2, -0.5, 0.5][i]), t, 0.32, room=0.4)
place(sfx, shimmer(1.6, 0.3, 1400), C["gapGlow"] - 0.4, 1.0, verb=0.7)
place(sfx, pan(glass(midi(86), 2.0, 0.6, 1.2), 0), C["gapGlow"], 0.1, verb=0.8)
place(sfx, whoosh(0.7, 0.35, -0.3, 0.3, 300, 3000), C["frontal"] - 0.45, 1.0)
place(sfx, ui_tap(1.0), C["tap"], 0.3, room=0.2)
place(sfx, whoosh(0.4, 0.22, 0, 0, 500, 2500), C["tap"] + 0.08, 1.0)                    # sheet slides up
for i in range(12):                                                                     # "Kitap molası"
    place(sfx, key_click(0.8 + 0.2 * (i % 2)), C["typeStart"] + i * 0.05, 0.12)
place(sfx, ui_tap(1.0), C["save"], 0.3, room=0.2)
place(sfx, whoosh(0.35, 0.2, 0, 0, 2500, 600), C["save"] + 0.05, 1.0)
place(sfx, pan(glass(midi(88), 1.6, 0.8, 1.0), 0), C["placed"], 0.13, verb=0.7)
place(sfx, pan(bell(midi(93), 1.4, 0.5), 0), C["placed"] + 0.02, 0.05, verb=0.8)

# ================================================================== 06 REPLAY (30–37)
beat(30.0, 35.5, 0.85, half=True)
bassline(30.0, 36.0, 0.9)
pads(30.0, 36.0, 0.8, cut=(800, 2200))
arp(30.0, 36.0, 0.7, 3000)
for i, t in enumerate(C["replayLayers"]):                                              # card layers landing
    place(sfx, pan(thock(260 + i * 30, 0.9), [-0.3, 0.3, -0.15, 0.15][i]), t, 0.26, room=0.4)
for i, t in enumerate(C["bars"]):
    n = int(0.5 * SR)
    tt = np.linspace(0, 1, n)
    rise = sine(midi(74 + i * 3) * (1 + 0.5 * tt), n) * np.exp(-tt * 3) * np.minimum(1, tt * 40)
    place(sfx, pan(rise, [-0.4, -0.13, 0.13, 0.4][i]), t, 0.06, verb=0.5)
    place(sfx, pan(glass(midi(84 + i * 3), 1.0, 0.6, 0.7), [-0.4, -0.13, 0.13, 0.4][i]), t + 0.32, 0.07, verb=0.5)
for i in range(14):                                                                     # digits rolling
    place(sfx, key_click(0.5), 32.1 + i * 0.07, 0.07)
place(sfx, ui_tap(0.9), C["replayTap"], 0.25)
# build to the drop: snare roll + riser, then 4 frames of air
for i in range(16):
    tt = 35.5 + i * (1.42 / 16)
    place(drums, snare(), tt, 0.18 + 0.5 * i / 15, room=0.3)
place(sfx, riser(1.45, 0.75, 300, 11000), 35.5, 1.0)

# ================================================================== 07 THE MASTERPIECE (37–42)
place(sfx, boom(1.0, 4.0, 32), C["drop"], 1.0, verb=0.35)
place(music, pan(braam([38, 45, 50, 53], 2.8), 0), C["drop"], 0.7, verb=0.4)
place(sfx, shatter(1.6, 0.45, 40), C["drop"], 1.0, verb=0.4)
beat(37.0, 42.0, 1.1)
bassline(37.0, 42.0, 1.15)
t = 37.0
while t < 42.0 - 1e-6:
    _, ch = bar_chord(t)
    place(music, pad(ch + [ch[0] + 12], BAR + 0.4, (1500, 4800), attack=0.02, release=0.4, voices=9, detune=0.2, width=1.0), t, 0.4, verb=0.35)
    t += BAR
arp(37.0, 42.0, 1.0, 5200)
for i, t in enumerate(C["mpText"]):
    place(sfx, pan(glass(midi([86, 89, 93][i]), 1.6, 1.0, 1.0), [-0.3, 0.3, 0][i]), t, 0.12, verb=0.6)
place(sfx, reverse_swell(0.7, 0.9, 1500), C["signature"] - 0.7, 1.0)

# ================================================================== 08 THE SIGNATURE (42–45)
place(sfx, boom(0.9, 3.0, 36), C["signature"], 0.9, verb=0.6)
place(music, pad([50, 57, 62, 66, 69, 74], 3.0, (900, 500), attack=0.01, release=1.6), C["signature"], 0.42, verb=0.8)  # D major: resolution
for m, d in ((74, 0.0), (78, 0.03), (81, 0.06), (86, 0.09)):
    place(sfx, pan(bell(midi(m), 3.0, 0.5), (d - 0.045) * 8), C["signature"] + d, 0.07, verb=0.9)
place(sfx, pan(glass(midi(93), 2.4, 0.7, 1.5), 0), C["sigLixi"], 0.1, verb=0.9)
place(sfx, pan(bell(midi(86), 2.0, 0.4), 0), C["sigUrl"], 0.05, verb=0.9)


# ================================================================== mix
def sidechain(bus, depth=0.5):
    """Duck a bus on every kick (the groove breathes)."""
    env = np.zeros(N)
    k_env = np.abs(drums).mean(axis=0)
    k_env = lp(k_env, 12)
    k_env /= max(k_env.max(), 1e-9)
    env = 1 - depth * np.clip(k_env * 2.2, 0, 1)
    return bus * env


def hall(x, rt=3.6, pre=0.03, hpf=200):
    n_ir = int(rt * SR)
    t = np.arange(n_ir) / SR
    irs = []
    for ch in range(2):
        ir = rng.standard_normal(n_ir) * np.exp(-6.9 * t / rt)
        ir = hp(lp(ir, 6500 - ch * 400), hpf)
        ir = np.concatenate([np.zeros(int(pre * SR)), ir])
        irs.append(ir / np.sqrt(np.sum(ir ** 2)))
    return np.vstack([signal.fftconvolve(x[0], irs[0])[:N], signal.fftconvolve(x[1], irs[1])[:N]])


music = sidechain(music, 0.45)
wet = hall(send, 3.8) * 0.5 + hall(send_s, 0.7, 0.008, 300) * 0.35
mix = music * 0.85 + drums * 0.8 + sfx * 0.95 + wet

# controlled silence before the first impact (reverb tails included)
s0, s1 = int(C["silence"] * SR), int(C["impact"] * SR)
ramp = int(0.03 * SR)
mask = np.ones(N)
mask[s0:s1] = 0
mask[s0 - ramp:s0] = np.linspace(1, 0, ramp)
mix *= mask

# glue compression + soft limiter, gentle final fade
env = np.sqrt(signal.lfilter([0.002], [1, -0.998], (mix ** 2).mean(axis=0)))
thr = 0.2
mix *= np.where(env > thr, (thr / np.maximum(env, 1e-9)) ** 0.4, 1.0)
fade = int(0.9 * SR)
mix[:, -fade:] *= np.linspace(1, 0, fade) ** 1.6
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
mix *= 10 ** (-0.3 / 20) / np.max(np.abs(mix))


def true_peak(x):
    return np.max(np.abs(signal.resample_poly(x, 4, 1, axis=1)))


def tp_limit(x, ceil_db=-1.0):
    """Look-ahead limiter on the 4× oversampled peak (inter-sample overs), ceiling in dBTP."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    ceil = 10 ** (ceil_db / 20)
    for _ in range(4):
        up = np.abs(signal.resample_poly(x, 4, 1, axis=1)).max(axis=0)
        pk = up[: x.shape[1] * 4].reshape(-1, 4).max(axis=1)
        g = np.minimum(1.0, ceil * 0.995 / np.maximum(pk, 1e-9))
        g = uniform_filter1d(minimum_filter1d(g, size=480), size=240)
        x = x * g
        if true_peak(x) <= ceil:
            break
    return x


mix = tp_limit(mix, -1.0) * 10 ** (-1.2 / 20)  # ≈ −14 LUFS integrated, ≈ −2 dBTP: headroom for AAC


def write(path, x):
    wavfile.write(path, SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16))


out = ROOT / "public" / "audio"
out.mkdir(parents=True, exist_ok=True)
write(out / "evolution-score.wav", mix)
stems = ROOT / "audio" / "stems"
stems.mkdir(exist_ok=True)
for name, x in (("evolution-music", music + drums), ("evolution-sfx", sfx)):
    write(stems / f"{name}.wav", x / max(np.max(np.abs(x)), 1e-9) * 10 ** (-1 / 20))

# 15 s teaser: three bar-aligned excerpts of the same mix, joined on the cut (6 ms micro-fades,
# no overlap, so the sound stays frame-locked to the picture cuts)
segs = [(6.0, 9.0), (11.0, 15.0), (37.0, 45.0)]
mf = int(0.006 * SR)
parts = []
for i, (a, b) in enumerate(segs):
    p = mix[:, int(a * SR):int(b * SR)].copy()
    if i > 0:
        p[:, :mf] *= np.linspace(0, 1, mf)
    if i < len(segs) - 1:
        p[:, -mf:] *= np.linspace(1, 0, mf)
    parts.append(p)
tease = np.concatenate(parts, axis=1)
write(out / "evolution-teaser.wav", tease[:, : int(15 * SR)])

rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)))
print(f"evolution-score.wav {DUR:.1f}s  true peak {20 * np.log10(true_peak(mix)):.2f} dBTP  rms {rms:.1f} dBFS  teaser {tease.shape[1] / SR:.3f}s")
