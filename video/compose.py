# Musique de fond originale, composée par programme (aucun échantillon, aucun droit de tiers).
# Usage : .venv/bin/python compose.py <durée en s> <sortie.wav>
# Do majeur, 100 BPM, grille Fa7M - La m7 - Do7M - Sol(add9), une mesure par accord.
# Structure : nappes seules au début, arpège à la mesure 3, pulsation à la mesure 5, fin sans percussion sur Do7M.
import sys, wave
import numpy as np

SR = 48000
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 53.5
OUT = sys.argv[2] if len(sys.argv) > 2 else 'music/aucteva-bed.wav'
BPM = 100
BEAT = 60 / BPM
BAR = 4 * BEAT
N = int(DUR * SR)
rng = np.random.default_rng(7)

def hz(m): return 440 * 2 ** ((m - 69) / 12)
# accords en notes MIDI (voicing serré, médium)
CHORDS = [
    [53, 57, 60, 64],  # Fa7M
    [57, 60, 64, 67],  # La m7
    [48, 52, 55, 59],  # Do7M
    [55, 59, 62, 69],  # Sol add9
]
ROOTS = [41, 45, 36, 43]
END_BARS = 2  # mesures finales sans percussion
nbars = int(np.ceil(DUR / BAR))

L = np.zeros(N); R = np.zeros(N)

def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N: return
    if i < 0: sig, i = sig[-i:], 0
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * np.sqrt(0.5 * (1 - pan))
    R[i:i + len(sig)] += sig * np.sqrt(0.5 * (1 + pan))

def env(n, a, r, sustain=True):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if sustain:
        tail = np.clip((n / SR - t) / max(r, 1e-4), 0, 1)
        return e * tail
    return e * np.exp(-t / r)

def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):  # filtre à un pôle, simple et doux
        acc = (1 - a) * x[i] + a * acc; y[i] = acc
    return y

def pad_note(f, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for det in (-0.12, 0.0, 0.11):  # trois voix légèrement désaccordées
        ff = f * 2 ** (det / 12)
        ph = rng.uniform(0, 2 * np.pi)
        s += np.sin(2 * np.pi * ff * t + ph) + 0.35 * np.sin(4 * np.pi * ff * t + ph) + 0.12 * np.sin(6 * np.pi * ff * t + ph)
    return s / 3 * env(n, 0.9, 0.8)

def pluck(f, dur=0.9):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.08) + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.05)
    return s * env(n, 0.004, 0.32, sustain=False)

def kick():
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 48 + 70 * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.11)

def hat():
    n = int(0.06 * SR); x = rng.standard_normal(n)
    x = x - lowpass(x, 6000)  # passe-haut grossier
    return x * np.exp(-np.arange(n) / SR / 0.018)

def bass(f, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + 0.15 * np.sin(4 * np.pi * f * t)) * env(n, 0.02, 0.25)

pads = np.zeros(N)
for b in range(nbars):
    t0 = b * BAR
    last = b >= nbars - END_BARS
    ch = CHORDS[2] if b == nbars - 1 else CHORDS[b % 4]
    root = ROOTS[2] if b == nbars - 1 else ROOTS[b % 4]
    for k, m in enumerate(ch):
        add(pad_note(hz(m), BAR + 0.9), t0 - 0.15, pan=(-0.35, 0.35, -0.15, 0.15)[k], gain=0.075)
    if b >= 1:
        add(bass(hz(root), BEAT * 1.8), t0, gain=0.22)
        add(bass(hz(root), BEAT * 1.6), t0 + 2 * BEAT, gain=0.16)
    if b >= 2:  # arpège en croches, motif montant puis redescendant
        notes = ch + [ch[0] + 12]
        order = [0, 2, 1, 3, 4, 3, 2, 1]
        for j, o in enumerate(order):
            if last and j > 4 and b == nbars - 1: break
            add(pluck(hz(notes[o] + 12)), t0 + j * BEAT / 2, pan=0.45 if j % 2 else -0.45, gain=0.09 if j % 4 else 0.12)
    if 4 <= b < nbars - END_BARS:
        add(kick(), t0, gain=0.32); add(kick(), t0 + 2 * BEAT, gain=0.24)

# écho stéréo (croche pointée) et réverbération par convolution d'un bruit à décroissance exponentielle
d = int(BEAT * 0.75 * SR)
eL, eR = L.copy(), R.copy()
for k, g in ((1, 0.28), (2, 0.14), (3, 0.07)):
    eL[d * k:] += (R if k % 2 else L)[:-d * k] * g
    eR[d * k:] += (L if k % 2 else R)[:-d * k] * g
irn = int(2.2 * SR); tt = np.arange(irn) / SR
def reverb(x, seed):
    ir = np.random.default_rng(seed).standard_normal(irn) * np.exp(-tt / 0.55)
    ir = lowpass(ir, 4500); ir /= np.sqrt((ir ** 2).sum())
    m = 1 << int(np.ceil(np.log2(len(x) + irn)))
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[: len(x)]
L = 0.8 * eL + 0.22 * reverb(eL, 1); R = 0.8 * eR + 0.22 * reverb(eR, 2)

# fondus et normalisation de crête (le niveau final est réglé par loudnorm dans export.sh)
fade = np.ones(N); fi = int(0.8 * SR); fo = int(3.0 * SR)
fade[:fi] = np.linspace(0, 1, fi) ** 2; fade[-fo:] = np.linspace(1, 0, fo) ** 1.5
L *= fade; R *= fade
peak = max(np.abs(L).max(), np.abs(R).max()); L /= peak / 0.89; R /= peak / 0.89
pcm = (np.stack([L, R], 1) * 32767).astype('<i2')
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print(OUT, f'{DUR:.1f} s, {nbars} mesures à {BPM} BPM')
