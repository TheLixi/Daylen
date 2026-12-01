"""
Daylen launch film — original score & sound design, synthesized procedurally.

No samples, loops or third-party audio are used: every sound below is generated
from oscillators, filtered noise and envelopes, so the result is fully original
and owned by Lixi Development. Timing comes from src/timeline.json (shared with
the video) so music and picture stay frame-accurate.

    python3 audio/compose.py        ->  public/audio/daylen-score.wav (+ stems)
"""
import json
import pathlib
import numpy as np
from scipy import signal

ROOT = pathlib.Path(__file__).resolve().parents[1]
TL = json.loads((ROOT / "src" / "timeline.json").read_text())
C = TL["cues"]
SR = 48000
DUR = float(TL["duration"])
N = int(SR * DUR)
BPM = TL["bpm"]
BEAT = 60.0 / BPM
BAR = BEAT * 4
rng = np.random.default_rng(20261203)

music = np.zeros((2, N))
sfx = np.zeros((2, N))
verb_send = np.zeros((2, N))


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def place(bus, sig, t0, gain=1.0, send=0.0):
    """Mix a mono or stereo signal into a bus at time t0 (seconds)."""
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
    bus[:, i0:i0 + n] += sig[:, j0:j0 + n] * gain
    if send:
        verb_send[:, i0:i0 + n] += sig[:, j0:j0 + n] * gain * send


def pan(sig, p):
    """Equal-power pan, p in [-1, 1]."""
    a = (p + 1) * np.pi / 4
    return np.vstack([sig * np.cos(a), sig * np.sin(a)])


def adsr(n, a, d, s, r, sustain_len=None):
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    if sustain_len is None:
        sustain_len = max(0, n - a - d - r)
    env = np.concatenate([
        np.linspace(0, 1, max(a, 1), endpoint=False),
        np.linspace(1, s, max(d, 1), endpoint=False),
        np.full(sustain_len, s),
        np.linspace(s, 0, max(r, 1)),
    ])
    return np.pad(env, (0, max(0, n - len(env))))[:n]


def polyblep_saw(freq, n, phase0=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    dt = f / SR
    ph = (phase0 + np.cumsum(dt)) % 1.0
    y = 2 * ph - 1
    m = ph < dt
    t = ph[m] / dt[m]
    y[m] -= t + t - t * t - 1
    m = ph > 1 - dt
    t = (ph[m] - 1) / dt[m]
    y[m] -= t * t + t + t + 1
    return y


def sine(freq, n, phase0=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    return np.sin(2 * np.pi * (phase0 + np.cumsum(f) / SR))


def lp(x, fc, order=2):
    sos = signal.butter(order, min(fc, SR * 0.45), "low", fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=-1)


def hp(x, fc, order=2):
    sos = signal.butter(order, fc, "high", fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=-1)


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, min(hi, SR * 0.45)], "band", fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=-1)


def sweep_lp(x, f_start, f_end, block=512):
    """Time-varying low-pass (exponential cutoff sweep), processed in blocks."""
    out = np.zeros_like(x)
    nb = int(np.ceil(x.shape[-1] / block))
    zi = None
    for b in range(nb):
        fc = f_start * (f_end / f_start) ** (b / max(nb - 1, 1))
        sos = signal.butter(2, min(fc, SR * 0.45), "low", fs=SR, output="sos")
        seg = x[..., b * block:(b + 1) * block]
        if zi is None:
            zi = np.zeros((sos.shape[0], 2)) if x.ndim == 1 else np.zeros((sos.shape[0], x.shape[0], 2))
        if x.ndim == 1:
            y, zi = signal.sosfilt(sos, seg, zi=zi)
        else:
            y, zi = signal.sosfilt(sos, seg, axis=-1, zi=zi)
        out[..., b * block:(b + 1) * block] = y
    return out


def noise(n):
    return rng.standard_normal(n)


# ---------------------------------------------------------------- instruments
def supersaw_chord(notes, dur, cutoff=(900, 2600), attack=1.2, release=1.8, voices=7, detune=0.18, width=0.9):
    n = int(dur * SR)
    out = np.zeros((2, n))
    for k, m in enumerate(notes):
        f0 = midi(m)
        for v in range(voices):
            cents = (v - (voices - 1) / 2) / ((voices - 1) / 2) * detune * 100
            f = f0 * 2 ** (cents / 1200)
            s = polyblep_saw(f, n, rng.random())
            p = ((v / (voices - 1)) * 2 - 1) * width * (1 if k % 2 == 0 else -1)
            out += pan(s, p) / (voices * len(notes)) * 1.6
    out = sweep_lp(out, cutoff[0], cutoff[1])
    out *= adsr(n, attack, 0.5, 0.85, release)
    return out


def sub_bass(note, dur, gain=1.0, attack=0.01, release=0.12):
    n = int(dur * SR)
    f = midi(note)
    s = sine(f, n) + 0.25 * np.tanh(2.5 * sine(f, n))
    return s * adsr(n, attack, 0.05, 0.9, release) * gain


def pluck(note, dur=0.35, bright=4200):
    n = int(dur * SR)
    f = midi(note)
    s = polyblep_saw(f, n) * 0.6 + polyblep_saw(f * 1.003, n) * 0.4
    s = sweep_lp(s, bright, 400)
    return s * adsr(n, 0.002, 0.18, 0.0, 0.1)


def bell(freq, dur=3.0, bright=1.0):
    """FM glass bell: inharmonic partials with long decays."""
    n = int(dur * SR)
    t = t_axis(dur)[:n]
    mod = np.sin(2 * np.pi * freq * 3.507 * t) * (2.2 * bright) * np.exp(-t * 3.0)
    s = np.sin(2 * np.pi * freq * t + mod)
    s += 0.35 * np.sin(2 * np.pi * freq * 2.756 * t) * np.exp(-t * 2.2)
    s += 0.18 * np.sin(2 * np.pi * freq * 5.404 * t) * np.exp(-t * 4.0)
    return s * np.exp(-t * (1.6 / max(dur / 3, 0.3))) * np.minimum(1, t * 400)


def kick(gain=1.0, punch=1.0):
    dur = 0.55
    t = t_axis(dur)
    f = 45 + 110 * np.exp(-t * 28) * punch
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6.5)
    click = hp(noise(len(t)), 2500) * np.exp(-t * 180) * 0.25
    return np.tanh((body + click) * 1.6) * gain


def clap(gain=1.0):
    dur = 0.45
    t = t_axis(dur)
    x = bp(noise(len(t)), 900, 5200)
    env = np.zeros_like(t)
    for d in (0.0, 0.011, 0.023):
        env += np.exp(-np.clip(t - d, 0, None) * 60) * (t >= d)
    env += np.exp(-t * 14) * 0.35
    return x * env * 0.5 * gain


def hat(open_=False, gain=1.0):
    dur = 0.32 if open_ else 0.07
    t = t_axis(dur)
    x = hp(noise(len(t)), 7500)
    return x * np.exp(-t * (11 if open_ else 70)) * 0.35 * gain


def tom(note, gain=1.0):
    dur = 0.6
    t = t_axis(dur)
    f = midi(note) * (1 + 0.6 * np.exp(-t * 18))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * gain


def impact(gain=1.0, length=3.5):
    """Cinematic hit: sub drop + noise burst + low distorted body."""
    t = t_axis(length)
    f = 32 + 70 * np.exp(-t * 9)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    burst = lp(noise(len(t)), 2400) * np.exp(-t * 7) * 0.6
    body = np.tanh(3 * polyblep_saw(midi(29), len(t))) * np.exp(-t * 3.5) * 0.25
    body = lp(body, 500)
    s = np.tanh((boom * 1.2 + burst + body) * 1.3)
    return s * gain


def whoosh(dur=1.2, rise=True, gain=1.0, pan_from=-0.8, pan_to=0.8):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = noise(n)
    # moving band-pass via two sweeps
    lo = 300 * (8 ** (t if rise else 1 - t))
    out = np.zeros(n)
    block = 512
    zi = None
    for b in range(0, n, block):
        fc = lo[b]
        sos = signal.butter(2, [fc, min(fc * 4, SR * 0.45)], "band", fs=SR, output="sos")
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        out[b:b + block], zi = signal.sosfilt(sos, x[b:b + block], zi=zi)
    env = np.sin(np.pi * t) ** 1.6
    sig = out * env * gain
    p = pan_from + (pan_to - pan_from) * t
    a = (p + 1) * np.pi / 4
    return np.vstack([sig * np.cos(a), sig * np.sin(a)])


def riser(dur=2.0, gain=1.0):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = sweep_lp(noise(n), 400, 9000) * (t ** 2.2)
    tone = polyblep_saw(110 * (2 ** (2.5 * t)), n) * (t ** 3) * 0.25
    tone = lp(tone, 3000)
    return (x * 0.6 + tone) * gain


def reverse_swell(dur=1.6, gain=1.0):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    x = hp(noise(n), 1500) * np.exp(-(1 - t) * 5)
    return x * t * gain


def tick(freq=2600, gain=1.0, dur=0.05):
    t = t_axis(dur)
    return np.sin(2 * np.pi * freq * t) * np.exp(-t * 120) * gain


def pop(freq=900, gain=1.0):
    t = t_axis(0.12)
    f = freq * (1 + 0.8 * np.exp(-t * 60))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38) * gain


def tape_stop(sig_len=0.25):
    pass


# ---------------------------------------------------------------- harmony
CH = {
    "F": (41, [57, 60, 64, 67]),
    "Am": (45, [60, 64, 67, 71]),
    "C": (48, [64, 67, 71, 74]),
    "G": (43, [59, 62, 64, 69]),
    "Fadd9": (41, [60, 65, 67, 72]),
}
PROG = ["F", "Am", "C", "G"]


def chord_at(t, start):
    i = int((t - start) // (BAR * 2)) % 4
    return PROG[i]


# ================================================================ SCENE 01 — ORIGIN (0–5)
t0 = 0.0
d = TL["scenes"]["origin"][1]
n = int((d + 1.0) * SR)
tt = np.arange(n) / SR
drone = (sine(midi(33), n) * 0.55 + sine(midi(40), n) * 0.25 + sine(midi(45) * 1.002, n) * 0.12)
drone *= np.clip(tt / 2.5, 0, 1) ** 1.5 * np.clip((d + 0.6 - tt) / 0.8, 0, 1)
place(music, drone, 0, 0.32)
air = sweep_lp(noise(n), 600, 3500) * np.clip(tt / 3, 0, 1) * np.clip((d - tt) / 0.6, 0, 1)
place(music, pan(air, 0) * np.array([[1.0], [0.92]]), 0, 0.05, send=0.4)
# particle sparkles accelerating toward the formation
times = np.sort(C["originParticles"] + (C["originForm"] - C["originParticles"]) * (rng.random(46) ** 0.6))
for tsp in times:
    f = rng.choice([1760, 2093, 2349, 2637, 3136, 3520])
    place(sfx, pan(bell(f, 1.2, 0.4), rng.uniform(-0.9, 0.9)), tsp, 0.035, send=0.7)
# formation: glass chord + soft sub
for k, m in enumerate([81, 88, 93, 97]):
    place(sfx, pan(bell(midi(m), 4.0, 0.7), (-0.5, 0.5, -0.2, 0.3)[k]), C["originForm"] + k * 0.02, 0.09, send=0.8)
place(sfx, impact(0.5, 3.0), C["originForm"], 0.35, send=0.3)
place(sfx, reverse_swell(1.4), C["originForm"] - 1.4, 0.08, send=0.5)
place(sfx, pan(bell(midi(93), 2.5, 0.3), 0.2), C["originPresents"], 0.06, send=0.8)
place(sfx, whoosh(1.0, True, 1.0, -0.6, 0.6), 4.2, 0.22, send=0.3)

# ================================================================ SCENE 02 — CHAOS (5–11)
c0, c1 = TL["scenes"]["chaos"]
stop = C["chaosStop"]
sixteenth = BEAT / 4
k = 0
t = c0
while t < stop - 0.01:
    prog = (t - c0) / (stop - c0)
    note = [33, 33, 45, 33, 36, 33, 45, 34][k % 8]
    s = polyblep_saw(midi(note), int(sixteenth * SR * 0.9))
    s = lp(s, 300 + 2600 * prog ** 1.5)
    s *= adsr(len(s), 0.002, 0.05, 0.4, 0.03)
    place(music, s, t, 0.22 + 0.15 * prog)
    if k % 2 == 0:
        place(sfx, pan(hat(False), 0.3 if k % 4 else -0.3), t, 0.5 + 0.4 * prog)
    if k % 4 == 0:
        place(sfx, kick(0.7, 0.6), t, 0.55 * (0.4 + prog))
    k += 1
    t += sixteenth
# clock ticks
for i, tc in enumerate(np.arange(c0, stop, BEAT)):
    place(sfx, pan(tick(4200 if i % 2 else 3400, 1, 0.03), -0.7 if i % 2 else 0.7), tc, 0.12)
# text hits: dissonant stab + glitch stutter
for key, chord in (("chaosText1", [45, 48, 51]), ("chaosText2", [46, 49, 52]), ("chaosText3", [47, 50, 53])):
    th = C[key]
    stab = sum(polyblep_saw(midi(m + 12), int(0.6 * SR)) for m in chord) / 3
    stab = lp(stab, 2800) * adsr(int(0.6 * SR), 0.003, 0.2, 0.2, 0.25)
    place(music, pan(stab, 0), th, 0.35, send=0.25)
    place(sfx, impact(0.6, 1.2), th, 0.4)
    g = hp(noise(int(0.04 * SR)), 2000) * 0.5
    for j in range(5):
        place(sfx, pan(g, rng.uniform(-1, 1)), th + 0.06 + j * 0.035, 0.25)
place(sfx, riser(stop - C["chaosText3"], 1.0), C["chaosText3"], 0.35, send=0.2)
# hard stop: everything after `stop` in this section is muted, then a tiny reverse "suck"
cut = int(stop * SR)
end_silence = int(c1 * SR)
fade = np.linspace(1, 0, 240)
for bus in (music, sfx):
    bus[:, cut:cut + 240] *= fade
    bus[:, cut + 240:end_silence] = 0
place(sfx, tick(180, 1.0, 0.18), stop, 0.25)

# ================================================================ SCENE 03 — REVEAL (11–19)
r0, r1 = TL["scenes"]["reveal"]
n = int((r1 - r0 + 2) * SR)
tt = np.arange(n) / SR
sub = sine(36.7, n) * np.clip(tt / 4.0, 0, 1) ** 2 * np.clip((r1 + 1 - r0 - tt) / 1.5, 0, 1)
place(music, sub, r0, 0.35)
# glass shimmer texture, densifying while the coil grows
for i in range(70):
    ts = C["revealLight"] + 0.3 + (C["revealImpact"] - C["revealLight"] - 0.6) * (rng.random() ** 0.7)
    f = midi(rng.choice([77, 81, 84, 88, 89, 93, 96]))
    place(sfx, pan(bell(f, 2.5, 0.5), rng.uniform(-0.95, 0.95)), ts, 0.028, send=0.85)
place(sfx, bell(midi(57), 5.0, 0.6), C["revealLight"], 0.12, send=0.8)
place(sfx, whoosh(2.2, True, 1.0, 0.7, -0.7), C["revealGrow"], 0.16, send=0.4)
place(sfx, bell(midi(81), 4.0, 0.9), C["revealSun"], 0.1, send=0.8)
# pad swell into the reveal
root, notes = CH["Fadd9"]
place(music, supersaw_chord(notes, C["revealImpact"] - C["revealSun"] + 0.2, (300, 2600), attack=2.2, release=0.3), C["revealSun"], 0.55, send=0.6)
place(music, riser(C["revealImpact"] - C["revealMorph"], 1.0), C["revealMorph"], 0.3, send=0.3)
place(sfx, reverse_swell(1.8), C["revealImpact"] - 1.8, 0.18, send=0.6)
# THE IMPACT
place(sfx, impact(1.0, 4.5), C["revealImpact"], 0.95, send=0.5)
for k2, m in enumerate([77, 84, 89, 93, 96]):
    place(sfx, pan(bell(midi(m), 5.0, 1.0), (-0.6, 0.6, -0.3, 0.3, 0)[k2]), C["revealImpact"] + k2 * 0.015, 0.08, send=0.9)
for k2, (chname, dur2) in enumerate((("F", 2.0), ("C", 1.6))):
    rootn, nts = CH[chname]
    st = C["revealImpact"] + (0 if k2 == 0 else 2.0)
    place(music, supersaw_chord([m - 12 for m in nts] + nts, dur2 + 0.6, (2200, 1400), attack=0.02, release=1.2), st, 0.62, send=0.55)
    place(music, sub_bass(rootn - 12, dur2, 1.0, 0.01, 0.5), st, 0.55)
place(sfx, pan(bell(midi(84), 3.0, 0.5), 0.3), C["revealTagline"], 0.08, send=0.8)
place(music, riser(r1 - (r1 - 1.6), 1.0), r1 - 1.6, 0.25, send=0.3)

# ================================================================ GROOVE (19–35) day + planner
g0 = TL["scenes"]["day"][0]
g1 = TL["scenes"]["planner"][1]


def groove(start, end, energy=1.0, claps_from=None, open_hats=True):
    beats = np.arange(start, end - 1e-6, BEAT)
    for i, tb in enumerate(beats):
        place(music, kick(1.0), tb, 0.78 * energy)
        if claps_from is not None and tb >= claps_from and i % 2 == 1:
            place(music, pan(clap(), 0.05), tb, 0.45 * energy, send=0.25)
        place(music, pan(hat(False), 0.25), tb + BEAT / 2, 0.45 * energy)
        if open_hats and i % 4 == 3:
            place(music, pan(hat(True), -0.25), tb + BEAT / 2, 0.25 * energy)
        for q in (BEAT / 4, BEAT * 3 / 4):
            place(music, pan(hat(False, 0.6), -0.35), tb + q, 0.25 * energy)


def harmony(start, end, gain=1.0, plucks=True, pad_cut=(700, 2200)):
    t = start
    while t < end - 1e-6:
        name = chord_at(t, start)
        seg = min(BAR * 2, end - t)
        rootn, nts = CH[name]
        place(music, supersaw_chord(nts, seg + 0.8, pad_cut, attack=0.4, release=0.9), t, 0.38 * gain, send=0.45)
        # sidechained sub/bass on 8ths
        for j, tb in enumerate(np.arange(t, t + seg - 1e-6, BEAT / 2)):
            b = sub_bass(rootn - 12 if j % 2 == 0 else rootn, BEAT / 2 * 0.9, 1.0, 0.004, 0.06)
            place(music, b, tb, 0.42 * gain)
        if plucks:
            arp = [nts[0] + 12, nts[2] + 12, nts[1] + 12, nts[3] + 12, nts[2] + 12, nts[1] + 12, nts[3] + 12, nts[2] + 24]
            for j, tb in enumerate(np.arange(t, t + seg - 1e-6, BEAT / 2)):
                p = pluck(arp[j % 8], 0.3, 5200)
                place(music, pan(p, -0.45 if j % 2 else 0.45), tb, 0.12 * gain, send=0.35)
                # ping-pong echo
                place(music, pan(p, 0.6 if j % 2 else -0.6), tb + BEAT * 0.75, 0.05 * gain, send=0.4)
        t += seg


groove(g0, g1, 1.0, claps_from=g0 + BAR)
harmony(g0, g1, 1.0)
place(sfx, impact(0.8, 2.5), g0, 0.55, send=0.3)
place(sfx, whoosh(0.9, True, 1.0, -0.8, 0.8), g0 - 0.45, 0.3, send=0.3)
# dashboard cards landing
for i in range(9):
    place(sfx, pan(pop(700 + i * 60), -0.5 + i * 0.12), C["dayCards"] + i * 0.25, 0.22)
    place(sfx, pan(tick(3800 + i * 120, 1, 0.04), 0.4 - i * 0.1), C["dayCards"] + i * 0.25 + 0.01, 0.07)
place(sfx, whoosh(1.0, False, 1.0, 0.8, -0.8), C["dayExplode"] - 0.2, 0.22, send=0.3)
place(sfx, whoosh(0.8, True, 1.0, -0.8, 0.8), C["dayRecombine"] - 0.2, 0.2, send=0.3)
for i in range(4):
    place(sfx, pan(pop(1100 + i * 90), 0), C["dayRecombine"] + 0.35 + i * 0.12, 0.12)
# into the planner
place(sfx, whoosh(1.2, True, 1.0, 0.8, -0.8), C["plannerIn"] - 0.7, 0.3, send=0.35)
for i in range(10):
    place(sfx, pan(tick(2800 + i * 80, 1, 0.03), -0.6 + i * 0.12), C["plannerDays"] + i * 0.11, 0.1)
for i in range(5):
    tb = C["plannerEvents"] + i * BEAT
    place(sfx, pan(pop(620 + i * 40), -0.3 + i * 0.15), tb, 0.25)
    place(sfx, pan(bell(midi([84, 88, 91, 86, 93][i]), 1.4, 0.35), -0.3 + i * 0.15), tb, 0.05, send=0.7)

# ================================================================ SCENE 06 — FOCUS (35–43): breakdown
f0, f1 = TL["scenes"]["focus"]
rootn, nts = CH["Am"]
place(music, supersaw_chord(nts, 4.4, (500, 1200), attack=1.0, release=1.5), f0, 0.36, send=0.7)
rootn2, nts2 = CH["F"]
place(music, supersaw_chord(nts2, 4.6, (1200, 700), attack=1.0, release=2.0), f0 + 4.0, 0.34, send=0.7)
place(music, sub_bass(33, 8.0, 1.0, 0.8, 1.5), f0, 0.3)
for i, tb in enumerate(np.arange(f0, f1 - 0.4, BEAT * 2)):
    place(music, kick(0.6, 0.4), tb, 0.35)
for i, tb in enumerate(np.arange(f0, f1, BEAT)):
    place(sfx, pan(tick(5200, 1, 0.025), -0.2 if i % 2 else 0.2), tb, 0.05)
place(sfx, impact(0.7, 3.0), f0, 0.5, send=0.4)
place(sfx, whoosh(2.0, True, 1.0, -0.2, 0.2), C["focusThrough"] - 0.6, 0.35, send=0.6)
for k2, m in enumerate([72, 76, 79, 83, 88]):
    place(sfx, pan(bell(midi(m), 2.6, 0.6), -0.4 + k2 * 0.2), C["focusComplete"] + k2 * 0.09, 0.08, send=0.8)
place(sfx, pop(950, 1.0), C["focusComplete"], 0.3)

# ================================================================ SCENE 07 — SMALL STEPS (43–49): build
s0, s1 = TL["scenes"]["steps"]
groove(s0, s1 - BAR / 2, 0.85, claps_from=s0)
harmony(s0, s1, 0.95)
for i, tb in enumerate(np.arange(s0, s1 - BAR / 2, BEAT)):
    place(sfx, pan(pop(800 + (i % 4) * 150), -0.6 if i % 2 else 0.6), tb, 0.14)
# snare roll into the hero
roll_start = s1 - BAR / 2
k3 = 0
t = roll_start
while t < s1 - 0.02:
    prog = (t - roll_start) / (s1 - roll_start)
    place(music, pan(clap(0.8), 0), t, 0.18 + 0.4 * prog)
    t += BEAT / (4 if prog < 0.5 else 8)
place(music, riser(BAR, 1.0), s1 - BAR, 0.45, send=0.25)
place(sfx, reverse_swell(1.2), s1 - 1.2, 0.25, send=0.5)

# ================================================================ SCENE 08 — HERO (49–56): climax
h0, h1 = TL["scenes"]["hero"]
place(sfx, impact(1.0, 4.0), h0, 1.0, send=0.5)
hero_prog = [("F", h0, 2.0), ("C", h0 + 2.0, 2.0), ("G", h0 + 4.0, 1.0)]
for name, st, du in hero_prog:
    rootn, nts = CH[name]
    place(music, supersaw_chord([m - 12 for m in nts] + nts + [nts[-1] + 12], du + 0.4, (2600, 3400), attack=0.03, release=0.5), st, 0.5, send=0.5)
    for j, tb in enumerate(np.arange(st, st + du - 1e-6, BEAT / 2)):
        place(music, sub_bass(rootn - 12, BEAT / 2 * 0.9, 1.0, 0.003, 0.05), tb, 0.48)
groove(h0, C["heroLogo"] - BEAT, 1.15, claps_from=h0)
for key in ("heroText1", "heroText2"):
    place(sfx, impact(0.8, 2.5), C[key], 0.7, send=0.4)
    place(music, tom(41, 1.0), C[key], 0.5, send=0.3)
    place(music, tom(36, 1.0), C[key] + 0.12, 0.45, send=0.3)
place(music, riser(C["heroLogo"] - (C["heroText2"] + 0.5), 1.0), C["heroText2"] + 0.5, 0.4, send=0.3)
# logo impact + resolving chord
place(sfx, impact(1.0, 5.0), C["heroLogo"], 0.95, send=0.6)
rootn, nts = CH["Fadd9"]
place(music, supersaw_chord([m - 12 for m in nts] + nts, h1 - C["heroLogo"] + 3.0, (2600, 900), attack=0.02, release=2.5), C["heroLogo"], 0.55, send=0.65)
place(music, sub_bass(29, 3.0, 1.0, 0.01, 1.5), C["heroLogo"], 0.5)
for k2, m in enumerate([77, 84, 89, 96]):
    place(sfx, pan(bell(midi(m), 5.0, 1.0), (-0.5, 0.5, -0.2, 0.2)[k2]), C["heroLogo"] + k2 * 0.02, 0.08, send=0.9)

# ================================================================ SCENE 09 — SIGNATURE (56–60)
place(sfx, bell(midi(81), 4.0, 0.8), C["signatureLogo"], 0.12, send=0.85)
place(sfx, bell(midi(88), 4.0, 0.6), C["signatureLogo"] + 0.03, 0.07, send=0.85)
place(sfx, impact(0.6, 3.0), C["signatureLixi"], 0.35, send=0.5)
place(sfx, pan(bell(midi(76), 3.0, 0.5), 0), C["signatureLixi"], 0.08, send=0.85)
place(music, supersaw_chord([53, 60, 65, 69], 4.5, (900, 500), attack=1.0, release=2.0), 56.0, 0.25, send=0.8)

# ---------------------------------------------------------------- section dynamics
def section_gain(bus, start, end, g, ramp=0.35):
    i0, i1, r = int(start * SR), int(end * SR), int(ramp * SR)
    env = np.ones(N)
    env[i0:i1] = g
    env[i0:i0 + r] = np.linspace(1, g, r)
    env[i1 - r:i1] = np.linspace(g, 1, r)
    bus *= env


# the focus scene is the film's quiet breath
section_gain(music, f0 + 0.6, f1 - 0.15, 0.42)
section_gain(verb_send, f0 + 0.6, f1 - 0.15, 0.6)

# ================================================================ reverb + master
def reverb(x, rt=3.2, predelay=0.025, mix=1.0):
    n_ir = int(rt * SR)
    t = np.arange(n_ir) / SR
    irs = []
    for ch in range(2):
        ir = rng.standard_normal(n_ir) * np.exp(-6.9 * t / rt)
        ir = lp(ir, 6000) if ch == 0 else lp(ir, 5600)
        ir = hp(ir, 180)
        ir = np.concatenate([np.zeros(int(predelay * SR)), ir])
        irs.append(ir / np.sqrt(np.sum(ir ** 2)))
    out = np.vstack([signal.fftconvolve(x[0], irs[0])[:N], signal.fftconvolve(x[1], irs[1])[:N]])
    return out * mix


wet = reverb(verb_send, 3.4, 0.03, 0.55)
# respect the hard stop in the chaos scene: kill the tail there too
wet[:, int(C["chaosStop"] * SR) + 2000:int(TL["scenes"]["chaos"][1] * SR)] *= 0.04
mix = music * 0.9 + sfx * 0.85 + wet

# gentle glue compression (RMS follower)
env = np.sqrt(signal.lfilter([0.002], [1, -0.998], (mix ** 2).mean(axis=0)))
thr = 0.22
gain = np.where(env > thr, (thr / np.maximum(env, 1e-9)) ** 0.35, 1.0)
mix *= gain
# final fade and soft limiter
fade_out = int(1.2 * SR)
mix[:, -fade_out:] *= np.linspace(1, 0, fade_out) ** 1.5
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
peak = np.max(np.abs(mix))
mix *= 10 ** (-1.0 / 20) / peak


def write_wav(path, x):
    from scipy.io import wavfile
    y = np.clip(x.T, -1, 1)
    wavfile.write(path, SR, (y * 32767).astype(np.int16))


out = ROOT / "public" / "audio"
out.mkdir(parents=True, exist_ok=True)
write_wav(out / "daylen-score.wav", mix)
stem_dir = ROOT / "audio" / "stems"
stem_dir.mkdir(exist_ok=True)
norm = 10 ** (-1.0 / 20)
for name, x in (("music", music + wet * 0.5), ("sfx", sfx)):
    write_wav(stem_dir / f"{name}.wav", x / max(np.max(np.abs(x)), 1e-9) * norm)
rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)))
print(f"daylen-score.wav  {DUR:.1f}s  peak -1.0 dBFS  rms {rms:.1f} dBFS")
