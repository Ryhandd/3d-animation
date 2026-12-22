#!/usr/bin/env python3
"""Sound for 3d-animation: every sound is synthesised here (numpy only), placed from the same timeline as the picture.
usage: audio.py timeline.json mix.wav"""
import json, os, subprocess, sys, wave, zlib
import numpy as np

SR = 44100
TAU = 2 * np.pi


def rng(s): return np.random.default_rng(zlib.crc32(str(s).encode()))
def T(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.004, r=0.1): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
def edges(x, a=0.01, b=0.02):
    n = len(x); i = min(n // 2, int(a * SR)); j = min(n // 2, int(b * SR)); x = x.copy()
    if i: x[:i] *= np.linspace(0, 1, i)
    if j: x[-j:] *= np.linspace(1, 0, j)
    return x
def band(x, lo, hi, soft=0.35):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    g = 1 / (1 + (lo / f) ** (2 / soft)) / (1 + (f / hi) ** (2 / soft)) if lo > 0 else 1 / (1 + (f / hi) ** (2 / soft))
    return np.fft.irfft(F * g, len(x))
def noise(d, lo, hi, r): n = max(64, int(d * SR)); x = band(r.standard_normal(n), lo, hi); return x / (np.abs(x).max() + 1e-9)
def smooth(r, n, rate): k = int(n / SR * rate) + 3; return np.interp(np.arange(n) / SR * rate, np.arange(k), r.random(k))
def sweep(f): return np.sin(TAU * np.cumsum(f) / SR)
def conv(x, ir): n = len(x) + len(ir) - 1; N = 1 << int(np.ceil(np.log2(n))); return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:n]
def loop(make, n):  # tile a texture with cross-fades so long scenes never click
    x = make; f = min(len(x) // 4, SR)
    y = x[:-f].copy(); y[:f] = y[:f] * np.sqrt(np.linspace(0, 1, f)) + x[-f:] * np.sqrt(np.linspace(1, 0, f))
    return np.tile(y, n // len(y) + 1)[:n]


NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}
def hz(n): return 440 * 2 ** ((NOTE[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)

# ------------------------------------------------------------------ music. "Daisy Bell" is by Harry Dacre, 1892, public domain.
DAISY = [("G5", 3), ("E5", 3), ("C5", 3), ("G4", 3), ("A4", 1), ("B4", 1), ("C5", 1), ("A4", 2), ("C5", 1), ("G4", 6), ("D5", 3), ("G5", 3), ("E5", 3), ("C5", 3), ("A4", 1), ("B4", 1), ("C5", 1), ("D5", 2), ("E5", 1), ("D5", 6),
         ("E5", 1), ("F5", 1), ("E5", 1), ("D5", 2), ("G5", 1), ("E5", 1), ("D5", 1), ("C5", 4), ("D5", 1), ("E5", 2), ("C5", 1), ("A4", 2), ("C5", 1), ("A4", 1), ("G4", 5), ("G4", 1), ("C5", 2), ("E5", 1), ("D5", 2), ("G4", 1), ("C5", 2), ("E5", 1), ("D5", 1), ("E5", 1), ("F5", 1), ("G5", 1), ("E5", 1), ("C5", 1), ("D5", 2), ("G4", 1), ("C5", 6)]
VOWEL = dict(a=(730, 1090, 2440), e=(530, 1840, 2480), i=(300, 2240, 3000), o=(520, 860, 2410), u=(320, 800, 2240))


def pluck(f, d, r=0.5, h=((1, 1), (2, .4), (3, .18), (4.02, .07)), a=0.003): t = T(d); return sum(k * np.sin(TAU * f * m * t) * np.exp(-t / (r / m ** .6)) for m, k in h) * np.minimum(1, t / a)
def put(buf, x, t, g=1.0):
    i = int(t * SR)
    if i >= len(buf) or i < 0: return
    j = min(len(buf), i + len(x)); buf[i:j] += x[:j - i] * g
def voice(notes, beat, tr, r):  # an old computer singing: gliding pitch, slow vibrato, formant vowels
    total = sum(b for _, b in notes) * beat; n = int((total + 1.2) * SR); f = np.zeros(n); am = np.zeros(n); F = np.zeros((3, n)); t = 0; vs = "eieiaeouaioe"
    for k, (nm, b) in enumerate(notes):
        i, j = int(t * SR), min(n, int((t + b * beat) * SR)); f[i:j] = hz(nm) * tr; m = j - i; e = np.minimum(1, np.arange(m) / (0.05 * SR)) * np.minimum(1, np.arange(m)[::-1] / (0.07 * SR)); am[i:j] = e * (0.85 + 0.15 * (b > 2)); v = VOWEL[vs[k % len(vs)]]
        for q in range(3): F[q, i:j] = v[q]
        t += b * beat
    f[f == 0] = hz(notes[-1][0]) * tr; k = int(0.085 * SR); ker = np.hanning(k) / np.hanning(k).sum(); f = np.convolve(np.pad(f, k, mode="edge"), ker, "same")[k:-k]; F = np.stack([np.convolve(np.pad(q, k, mode="edge"), ker, "same")[k:-k] for q in F]); tt = np.arange(n) / SR
    f = f * (1 + 0.007 * np.sin(TAU * 5.1 * tt) + 0.004 * np.sin(TAU * 0.37 * tt)); ph = TAU * np.cumsum(f) / SR; out = np.zeros(n)
    for h in range(1, 15): fh = f * h; g = sum(a / (1 + ((fh - F[q]) / bw) ** 2) for q, (a, bw) in enumerate(((1, 95), (.55, 120), (.28, 170)))); out += np.sin(ph * h) * g / h ** .35
    return out * am


def music(kind, total, o):
    n = int((total + 1) * SR); r = rng("music" + kind)
    if kind in ("eerie", "musicbox"):
        beat = o.get("beat", 0.46); L = sum(b for _, b in DAISY) * beat + 3 * beat; tr = 2 ** (-6 / 12); m = int(L * SR) + SR; x = np.zeros(m); t = 0
        for nm, b in DAISY: put(x, pluck(hz(nm) * tr * 2 * (1 + r.normal(0, .003)), 2.6, 0.85), t, 0.10 if kind == "eerie" else 0.2); (b >= 3) and put(x, pluck(hz(nm) * tr / 2, 2.6, 1.1), t, 0.09); t += b * beat
        if kind == "eerie": v = voice(DAISY, beat, tr / 1.0, r); v = band(v, 260, 3000); v = np.round(v / np.abs(v).max() * 40) / 40; put(x, v, 0, 0.23)
        ch = [("F#2", "A#2", "C#3"), ("D#2", "F#2", "A#2"), ("B1", "D#2", "F#2"), ("C#2", "F2", "G#2")]; tt = np.arange(m) / SR
        for i in range(int(L / (6 * beat)) + 1):
            c = ch[i % 4]; d = T(6 * beat + 1.5); pad = sum(np.sin(TAU * hz(q) * d + r.random() * 6) + .45 * np.sin(TAU * hz(q) * 2.004 * d) for q in c) * np.minimum(1, d / 1.2) * np.minimum(1, d[::-1] / 1.4); put(x, pad, i * 6 * beat, 0.026)
        if kind == "eerie":
            for i in range(int(L / beat / 3) + 1): d = T(.5); put(x, sweep(46 + 34 * np.exp(-d * 24)) * np.exp(-d / .16), i * 3 * beat, 0.3); (i % 2) and put(x, noise(.05, 3000, 9000, r) * env(int(.05 * SR), .001, .012), i * 3 * beat + 2 * beat, 0.05)
        x += noise(len(x) / SR, 1500, 7000, r)[:len(x)] * 0.006; x = echo(x, .33, .36, 4); x *= 1 + 0.05 * np.sin(TAU * .4 * tt)
    elif kind in ("lofi", "happy"):
        bpm = o.get("bpm", 78 if kind == "lofi" else 112); b = 60 / bpm; prog = [["C4", "E4", "G4", "B4"], ["A3", "C4", "E4", "G4"], ["F3", "A3", "C4", "E4"], ["G3", "B3", "D4", "F4"]] * 2; L = len(prog) * 4 * b; m = int((L + 1) * SR); x = np.zeros(m); mel = ["E5", "G5", "A5", "G5", "E5", "D5", "C5", "D5", "E5", "C5", "D5", "A4", "G4", "A4", "C5", "D5"]
        for i, c in enumerate(prog):
            t0 = i * 4 * b
            for k in range(8 if kind == "happy" else 4):
                st = t0 + k * (b / 2 if kind == "happy" else b)
                for j, q in enumerate(c): put(x, pluck(hz(q) * (2 if kind == "happy" else 1), .9, .22 if kind == "happy" else .55), st + j * .011, .045 if (k % 2 == 0 or kind == "lofi") else .03)
            for k in (0, 2.5) if kind == "lofi" else (0, 1, 2, 3): d = T(.3); put(x, sweep(48 + 80 * np.exp(-d * 34)) * np.exp(-d / .11), t0 + k * b, .3)
            for k in (1, 3): put(x, noise(.16, 900, 5500, r) * env(int(.16 * SR), .001, .05), t0 + k * b, .1)
            for k in range(8): put(x, noise(.04, 6000, 14000, r) * env(int(.04 * SR), .001, .011), t0 + k * b / 2 + (.03 if k % 2 else 0), .035)
            put(x, pluck(hz(c[0]) / 2, 1.4, .5, ((1, 1), (2, .3))), t0, .17); put(x, pluck(hz(c[0]) / 2, .8, .4, ((1, 1), (2, .3))), t0 + 2.5 * b, .12); 
            for k in range(2): put(x, pluck(hz(mel[(i * 2 + k) % 16]), 1.3, .4), t0 + (k * 2 + .5) * b, .06)
        x = band(x, 30, 5200 if kind == "lofi" else 9000); 
        if kind == "lofi": x += noise(len(x) / SR, 2000, 8000, r)[:len(x)] * .004 * (smooth(r, len(x), 9) > .4)
    elif kind == "sad":
        b = 60 / o.get("bpm", 62); prog = [("A2", "E3", "C4", "E4"), ("F2", "C3", "A3", "C4"), ("C3", "G3", "E4", "G4"), ("G2", "D3", "B3", "D4")] * 2; mel = ["E5", "D5", "C5", "B4", "C5", "A4", "G4", "B4"]; x = np.zeros(int((len(prog) * 4 * b + 2) * SR))
        for i, c in enumerate(prog): [put(x, pluck(hz(q), 3.2, 1.3), (i * 4 + k) * b, .1) for k, q in enumerate(c)]; put(x, pluck(hz(mel[i]), 3.5, 1.6), i * 4 * b, .12)
        x = echo(x, .41, .3, 4)
    elif kind == "tension":
        x = np.zeros(int(24 * SR)); t = np.arange(len(x)) / SR; x += (np.sin(TAU * 55 * t) + .6 * np.sin(TAU * 58.3 * t) + .3 * np.sin(TAU * 110.7 * t)) * .07 * (.7 + .3 * np.sin(TAU * t / 12)); s = band(r.standard_normal(len(x)), 700, 1500); x += s / np.abs(s).max() * .05 * smooth(r, len(x), .4)
        for i in range(24): d = T(.4); put(x, sweep(42 + 20 * np.exp(-d * 20)) * np.exp(-d / .12), i, .3); put(x, sweep(42 + 20 * np.exp(-d * 20)) * np.exp(-d / .1), i + .28, .18)
        for i in range(4): put(x, pluck(hz(["E6", "F6", "E6", "D#6"][i]), 5, 2.2, ((1, 1), (2.76, .3), (5.4, .1))), i * 6 + 2, .035)
    else: return np.zeros(n)
    return loop(x, n)


def echo(x, d, fb, taps):
    y = x.copy(); k = int(d * SR)
    for i in range(1, taps + 1):
        if k * i < len(x): y[k * i:] += x[:-k * i] * fb ** i
    return y


# ------------------------------------------------------------------ ambience (20-30 s textures)
def amb(kind):
    r = rng("amb" + kind); d = 24; n = d * SR; x = np.zeros(n); t = np.arange(n) / SR; mv = lambda rate: smooth(r, n, rate)
    if kind == "wind": x = noise(d, 90, 520, r) * (.25 + .75 * mv(.35) ** 2) * .32 + noise(d, 500, 1600, r) * mv(.5) ** 3 * .1
    if kind == "breeze": x = noise(d, 120, 900, r) * (.4 + .6 * mv(.4)) * .1 + noise(d, 2500, 7000, r) * mv(.7) ** 2 * .035
    if kind == "room": x = noise(d, 60, 420, r) * .035 + np.sin(TAU * 100 * t) * .004 + np.sin(TAU * 200 * t) * .0025
    if kind == "rain": x = noise(d, 900, 9000, r) * .13 * (.85 + .15 * mv(.4)) + noise(d, 150, 700, r) * .06; [put(x, noise(.03, 1500, 6000, r) * env(int(.03 * SR), .001, .007), r.random() * (d - .1), .12 * r.random()) for _ in range(420)]
    if kind == "sea": [put(x, noise(6.5, 180, 3200, r) * np.sin(np.linspace(0, np.pi, int(6.5 * SR))) ** 2.2, q * 4.6 + r.random(), .22) for q in range(5)]; x += noise(d, 60, 300, r) * .06
    if kind == "city": x = noise(d, 50, 330, r) * .16 * (.7 + .3 * mv(.3)) + noise(d, 500, 2200, r) * .025; [put(x, edges(sum(np.sign(np.sin(TAU * f * T(.35))) for f in (410, 516)), .02, .05), 3 + q * 6.7 + r.random() * 3, .006) for q in range(3)]
    if kind == "crowd": 
        for q in range(46): f = r.uniform(110, 250); dd = r.uniform(.15, .5); tt = T(dd); v = sum(np.sin(TAU * f * h * tt * (1 + .02 * np.sin(TAU * 4 * tt))) / (1 + ((f * h - r.choice([500, 700, 1200])) / 200) ** 2) for h in range(1, 12)); put(x, edges(v, .04, .08), r.random() * (d - .6), .03)
        x = echo(x, .06, .4, 3) + noise(d, 200, 900, r) * .012
    if kind == "fire": x = noise(d, 80, 600, r) * .05 * (.6 + .4 * mv(3)); [put(x, noise(.02, 1200, 9000, r) * env(int(.02 * SR), .0005, .004), r.random() * (d - .1), .35 * r.random() ** 2) for _ in range(210)]
    if kind == "sizzle": x = noise(d, 3200, 12000, r) * .045 * (.6 + .4 * mv(5)); [put(x, noise(.012, 2500, 10000, r) * env(int(.012 * SR), .0005, .003), r.random() * (d - .1), .12 * r.random()) for _ in range(330)]
    if kind == "birds":
        for q in range(26):
            t0 = r.random() * (d - 1.4); f = r.uniform(2300, 4600); g = r.uniform(.015, .05)
            for k in range(r.integers(2, 7)): dd = r.uniform(.05, .11); u = np.linspace(0, 1, int(dd * SR)); put(x, sweep(f * (1 + r.uniform(-.18, .25) * u + .05 * np.sin(u * 26))) * np.sin(u * np.pi) ** 1.4, t0 + k * r.uniform(.1, .17), g)
    if kind == "crickets":
        for f, rate, ph in ((4300, 2.1, 0), (4720, 1.7, .4), (3900, 2.6, .8)): g = (np.sin(TAU * 27 * t) > 0) * np.clip(np.sin(TAU * rate * t / 2 + ph) * 3, 0, 1); x += np.sin(TAU * f * t) * np.convolve(g, np.ones(60) / 60, "same") * .012
        for q in range(9): t0 = r.random() * (d - 1); [put(x, sweep(np.linspace(520, 380, int(.09 * SR))) * np.hanning(int(.09 * SR)), t0 + k * .13, .03) for k in range(r.integers(2, 5))]
        x += noise(d, 100, 500, r) * .02
    if kind == "farm":
        x = amb("breeze") + amb("birds") * .8
        for q in range(7): t0 = r.random() * (d - 1.2); [put(x, cluck(r), t0 + k * r.uniform(.16, .3), .045) for k in range(r.integers(2, 6))]
        u = np.linspace(0, 1, int(1.5 * SR)); f = 620 * np.interp(u, [0, .12, .22, .5, .8, 1], [.8, 1, 1.02, 1.45, 1.35, .8]); g = np.interp(u, [0, .1, .13, .2, .23, .4, .9, 1], [0, 1, .15, 1, .1, 1, .8, 0]); put(x, sum(np.sin(h * TAU * np.cumsum(f) / SR) / h for h in (1, 2, 3, 4)) * g, 14.5, .022)
    if kind == "tv": x = band(amb("crowd"), 400, 2600) * .7
    return x


def cluck(r): u = np.linspace(0, 1, int(.075 * SR)); f = 760 * (1 - .4 * u) * r.uniform(.9, 1.15); return sum(np.sin(h * TAU * np.cumsum(f) / SR) / h for h in (1, 2, 3)) * np.sin(u * np.pi)
AMB_SET = dict(office=["room"], room=["room"], warung=["farm", "sizzle"], village=["farm"], ricefield=["breeze", "birds", "crickets*.25"], forest=["breeze", "birds"], trail=["breeze", "birds"], mountain=["wind"], summit=["wind", "wind"], savanna=["breeze", "birds*.4"], farm=["wind*.7", "birds*.5"], basecamp=["wind*.6", "birds*.6"], city=["city", "crowd*.5"], market=["crowd", "sizzle*.6", "city*.4"], park=["breeze", "birds"], beach=["sea", "breeze"], road=["breeze", "birds*.6"])
AMB_NIGHT = dict(office=["room"], room=["room", "crickets*.3"], warung=["crickets", "sizzle*.7"], city=["city*.7", "crickets*.2"], market=["crowd", "sizzle*.6", "city*.4"], beach=["sea"], mountain=["wind", "crickets*.25"], summit=["wind", "wind"], savanna=["crickets", "fire", "breeze"])


# ------------------------------------------------------------------ effects
def fx(name, r, **k):
    if name == "pop": u = T(.06); return sweep(420 + 9000 * u) * env(len(u), .002, .016) * .3
    if name == "step":
        s = k.get("surface", "hard"); a, b, d = dict(hard=(180, 2400, .05), wood=(110, 1100, .07), grass=(900, 5500, .11), dirt=(260, 3000, .09), gravel=(700, 7000, .13), wet=(500, 5200, .13))[s]; x = noise(d + .05, a, b, r) * env(int((d + .05) * SR), .003, d / 2.4); q = T(.07); th = np.sin(TAU * 78 * q) * env(len(q), .002, .018); x[:len(th)] += th * (.8 if s in ("hard", "wood") else .4)
        if s in ("gravel", "grass", "dirt"): x[int(.045 * SR):] += (noise(d + .05, a, b, r) * env(int((d + .05) * SR), .01, d / 3))[:-int(.045 * SR)] * .5
        return x * .22
    if name == "whoosh": d = k.get("d", .4); u = np.linspace(0, 1, int(d * SR)); x = noise(d, 300, 2200, r) + .7 * noise(d, 1500, 6000, r) * u; return x[:len(u)] * np.sin(u ** .8 * np.pi) ** 2 * .22
    if name == "hit": u = T(1.1); x = sweep(38 + 70 * np.exp(-u * 26)) * np.exp(-u / .3) * .75; q = noise(.12, 100, 1500, r) * env(int(.12 * SR), .001, .03); x[:len(q)] += q * .35; return x
    if name == "sting": u = T(1.6); x = sum(np.sin(TAU * f * u + i) for i, f in enumerate((233, 247, 349, 370, 494))) * np.exp(-u / .42) * .07; return x * np.minimum(1, u / .006) + np.pad(fx("hit", r), (0, len(u)))[:len(u)] * .6
    if name == "riser": d = k.get("d", 1.5); u = np.linspace(0, 1, int(d * SR)); return (sweep(120 + 620 * u ** 2) * .12 + noise(d, 800, 6000, r)[:len(u)] * .18) * u ** 2.2
    if name == "ding": x = np.zeros(int(.8 * SR)); put(x, pluck(1568, .7, .16), 0, .13); put(x, pluck(2093, .65, .16), .09, .13); return x
    if name == "send": u = T(.13); return sweep(700 + 4200 * u) * env(len(u), .004, .045) * .16
    if name == "key": return noise(.02, 1800, 7000, r) * env(int(.02 * SR), .0005, .004) * .12
    if name == "ringback": u = T(1.0); return edges(np.sin(TAU * 425 * u) + .15 * np.sin(TAU * 850 * u), .01, .02) * .09
    if name == "ring": u = T(1.1); return edges((np.sin(TAU * 1180 * u) + .6 * np.sin(TAU * 1480 * u)) * (np.sin(TAU * 21 * u) > -.2), .01, .1) * .1
    if name == "buzz": u = T(.45); return edges(np.sign(np.sin(TAU * 155 * u)) * .5 + np.sin(TAU * 155 * u), .02, .05) * .06
    if name == "pick": return np.concatenate([fx("key", r) * 2.2, np.zeros(1500), fx("key", r) * 1.4])
    if name == "pen": d = k.get("d", .2); u = np.linspace(0, 1, int(d * SR)); return noise(d, 2200, 8000, r)[:len(u)] * (.35 + .65 * smooth(r, len(u), 34)) * np.sin(u * np.pi) ** .5 * .085
    if name == "paper": u = np.linspace(0, 1, int(.38 * SR)); return noise(.38, 1500, 9000, r)[:len(u)] * smooth(r, len(u), 60) ** 2 * np.sin(u * np.pi) * .32
    if name == "stamp": x = fx("hit", r)[:int(.4 * SR)] * .7; q = noise(.06, 300, 3500, r) * env(int(.06 * SR), .001, .014); x[:len(q)] += q * .5; return x
    if name == "door": d = .75; u = np.linspace(0, 1, int(d * SR)); f = 260 + 130 * np.sin(u * 7) + 60 * smooth(r, len(u), 13); x = (np.sign(np.sin(TAU * np.cumsum(f) / SR)) * (smooth(r, len(u), 45) > .42)) * np.sin(u * np.pi) * .028; put(x, noise(.09, 70, 900, r) * env(int(.09 * SR), .001, .025), .6, .4); return x
    if name == "cup": return pluck(2350, .3, .06, ((1, 1), (2.7, .5), (4.6, .25))) * .11
    if name == "meow": u = np.linspace(0, 1, int(.6 * SR)); f = 560 * np.interp(u, [0, .3, 1], [.85, 1.35, .8]); return sum(np.sin(h * TAU * np.cumsum(f) / SR) / (1 + ((f * h - 1300) / 700) ** 2) for h in range(1, 8)) * np.sin(u * np.pi) ** .7 * .075
    if name == "cluck": return np.concatenate([np.concatenate([cluck(r), np.zeros(int(.07 * SR))]) for _ in range(4)]) * .1
    if name == "bark": u = np.linspace(0, 1, int(.16 * SR)); one = (sum(np.sin(h * TAU * np.cumsum(420 * (1.25 - .6 * u)) / SR) / h for h in range(1, 7)) + noise(.16, 400, 2500, r)[:len(u)]) * np.sin(u * np.pi) * .08; return np.concatenate([one, np.zeros(int(.13 * SR)), one])
    if name == "heart": q = T(.2); b = sweep(58 + 26 * np.exp(-q * 30)) * env(len(q), .003, .05); return np.concatenate([b, np.zeros(int(.08 * SR)), b * .7]) * .55
    if name == "thunder": d = 3.4; u = T(d); return noise(d, 30, 330, r)[:len(u)] * np.exp(-u / 1.1) * np.minimum(1, u / .05) * (.5 + .5 * smooth(r, len(u), 6)) * .75
    if name == "shutter": return np.concatenate([fx("key", r) * 3, np.zeros(1800), fx("key", r) * 2.4])
    if name == "clap": x = np.zeros(int(1.9 * SR)); [put(x, noise(.03, 700, 4200, r) * env(int(.03 * SR), .0008, .008), r.random() * 1.7, .16 * r.random()) for _ in range(130)]; return x
    if name == "laugh": x = np.zeros(int(1.0 * SR)); [put(x, babble("a", 210 * (1 - .04 * i), .09), i * .15, .8) for i in range(6)]; return x
    if name == "gasp": u = np.linspace(0, 1, int(.32 * SR)); return noise(.32, 900, 5000, r)[:len(u)] * u ** .6 * (1 - u) ** .4 * .16
    if name == "tick": return noise(.014, 2400, 6500, r) * env(int(.014 * SR), .0005, .0025) * .11
    if name == "zip": u = np.linspace(0, 1, int(.42 * SR)); return noise(.42, 1800, 9000, r)[:len(u)] * (np.sin(TAU * np.cumsum(50 + 90 * u) / SR) > 0) * np.sin(u * np.pi) * .09
    if name == "engine":  # pass-by: loudness, pan and pitch follow the distance; k: d, dist(array fn), base
        d, D, v = k["d"], k["dist"], k.get("vel", 0); n = int(d * SR); u = np.linspace(0, d, n); ds = np.interp(u, np.linspace(0, d, len(D)), D); dop = 1 - np.gradient(ds, 1 / SR) / 340; f = k.get("base", 52) * dop * (1 + .025 * smooth(r, n, 5)) * np.interp(u, [0, min(.8, d / 2), d], [k.get("rev0", 1), 1, 1]); p = TAU * np.cumsum(f) / SR; x = sum(np.sin(h * p + h) / h ** .75 for h in (1, 2, 3, 4, 6, 8, 11)) + .5 * band(r.standard_normal(n), 200, 2300) * (.6 + .4 * np.sin(p)); return edges(band(x, 45, 2600), .05, .1) * .11 / (1 + (ds / 3.2) ** 1.6)
    if name == "drone": d = k["d"]; u = T(d); f = 172 * (1 + .03 * smooth(r, len(u), 2)); p = TAU * np.cumsum(f) / SR; return edges(sum(np.sin(h * p) / h for h in (1, 2, 3, 5, 7)), .3, .3) * .022
    return np.zeros(8)


def babble(v, f0, d):  # one syllable of character "speech"
    u = np.linspace(0, 1, int(d * SR)); f = f0 * (1.05 - .1 * u); p = TAU * np.cumsum(f) / SR; F = VOWEL.get(v, VOWEL["u"]); return sum(np.sin(h * p) * sum(a / (1 + ((f0 * h - q) / 130) ** 2) for a, q in zip((1, .5, .22), F)) for h in range(1, 13)) * np.sin(u * np.pi) ** .55 * .17


SURF = dict(office="hard", room="hard", warung="hard", city="hard", market="hard", forest="dirt", trail="dirt", mountain="gravel", summit="gravel", savanna="grass", park="hard", beach="dirt", road="hard", village="grass", ricefield="dirt", farm="dirt", basecamp="dirt")


def load(p):
    q = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True)
    if q.returncode: print("cannot read sound file:", p, file=sys.stderr); return np.zeros(8)
    return np.frombuffer(q.stdout, np.float32).astype(float)


def main(src, dst):
    st = json.load(open(src, encoding="utf-8")); S = st["scenes"]; o = st.get("sound") or {}; base = st.get("_base", "."); path = lambda p: p if os.path.isabs(p) else os.path.join(base, p)
    total = sum(s["duration"] for s in S); n = int(total * SR) + 1; dry = np.zeros((2, n)); wet = np.zeros((2, n)); A = np.zeros((2, n)); vo = np.zeros(n); cache = {}; talk = np.zeros(n)
    def add(x, t, g=1.0, pan=0.0, room=False):
        i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        if i >= n or not len(x): return
        j = min(n, i + len(x)); x = x[:j - i] * g; a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; b = wet if room else dry; b[0, i:j] += x * np.cos(a) * 1.25; b[1, i:j] += x * np.sin(a) * 1.25
    vol = np.ones(n); mus = o.get("music", "eerie"); 
    for si, s in enumerate(S):
        t0, d = s["_start"], s["duration"]; i0, i1 = int(t0 * SR), min(n, int((t0 + d) * SR)); r = rng(f"scene{si}"); views = s.get("split") or [s]
        if s.get("musicVolume") is not None: vol[i0:i1] = s["musicVolume"]
        elif s.get("music") == "none": vol[i0:i1] = 0
        for v in views:  # ---- ambience
            ins = v.get("insert"); inside = v.get("set") in ("office", "room"); names = v.get("ambience") or s.get("ambience")
            if isinstance(names, str): names = [names]
            if names is None: names = [] if not v.get("set") else (AMB_NIGHT.get(v["set"], ["crickets", "breeze*.6"]) if v.get("time") == "night" else AMB_SET.get(v["set"], ["breeze"])) if not ins else ["room*.6"] if ins["type"] != "map" else ["wind*.8"]
            names = [x for x in names if x != "none"] + (["rain"] if v.get("rain") or v.get("time") == "rain" or v.get("weather") == "rain" else [])
            for q in names:
                nm, _, g = q.partition("*"); 
                if nm not in cache: cache[nm] = amb(nm)
                m = i1 - i0; off = (i0 + zlib.crc32(nm.encode()) % (10 * SR)); x = loop(cache[nm], off % (20 * SR) + m)[-m:]; x = x * float(g or 1) / len(views) ** .5; f = min(m // 3, int(.18 * SR)); e = np.ones(m); e[:f] = np.sin(np.linspace(0, np.pi / 2, f)); e[-f:] = np.cos(np.linspace(0, np.pi / 2, f)); k = 700; A[0, i0:i1] += x * e; A[1, i0:i1] += np.roll(x, k) * e
            # ---- people
            for c in v.get("characters", []):
                px = (c.get("pos") or [0, 0, 0])[0] / 5
                for m in c.get("moves") or []:
                    p0 = c.get("_p", c.get("pos") or [0, 0, 0]); L = float(np.hypot(m["to"][0] - p0[0], m["to"][2] - p0[2])); c["_p"] = m["to"]; D = max(.05, m["end"] - m["at"]); sp = L / D; stride = (.42 if sp > 2.2 else .27) * 2; ns = int(L / stride); sf = v.get("surface") or SURF.get(v.get("set"), "hard")
                    if v.get("rain") or v.get("time") == "rain": sf = "wet"
                    for q in range(ns): add(fx("step", r, surface=sf), t0 + m["at"] + (q + .5) / max(1, ns) * D, .75 * r.uniform(.75, 1.1), px, inside)
            pos = {c.get("id"): (c.get("pos") or [0, 0, 0])[0] / 4 for c in v.get("characters", [])}; pitch = {}
            for c in v.get("characters", []): h = zlib.crc32(str(c.get("id")).encode()) % 100 / 100; lk = c.get("look") or {}; fem = lk.get("hairstyle") in ("hijab", "long", "bob", "ponytail", "bun") or lk.get("lips"); pitch[c.get("id")] = c.get("voicePitch") or ((225 if fem else 118) * (1 + .28 * h)) * (1.5 if (c.get("scale") or 1) < .85 else 1)
            for b in (v.get("bubbles") or []) + ((s.get("bubbles") or []) if s is not v else []):
                w = b["who"] if "who" in b else None; pn = pos.get(w, 0); th = b.get("kind") == "thought"; sh = b.get("kind") == "shout"; add(fx("pop", r), t0 + b["at"], .5, pn); m0, m1 = int((t0 + b["at"]) * SR), int((t0 + b["at"] + b["type_dur"]) * SR); talk[m0:m1] = 1
                if o.get("voices", True) and not v.get("narration"):
                    tx = b["text"].replace("[[", "").replace("]]", "").lower(); last = -9
                    for ci, ch in enumerate(tx):
                        if ch in "aiueo" and ci - last >= 2: last = ci; f0 = pitch.get(w, 150) * (1.18 if sh else 1) * r.uniform(.93, 1.1) * (1.13 if tx.rstrip().endswith("?") and ci > len(tx) * .7 else 1); x = babble(ch, f0, .085); add(band(x, 250, 1500) if th else x, t0 + b["at"] + .12 + ci / b["cps"], (.95 if sh else .42 if th else .6) * o.get("voiceVolume", 1), pn * .7, inside)
                if sh: add(fx("hit", r), t0 + b["at"], .33)
            for e in v.get("emotes") or []: nm = {"!": "sting", "!!": "sting", "?!": "sting", "?": "ding", "idea": "ding", "...": "tick", "heart": "ding", "note": "ding"}.get(e["type"]); nm and add(fx(nm, r), t0 + e.get("at", 0), .6, pos.get(e.get("who"), 0))
            # ---- props that make noise
            for p in v.get("props") or []:
                ty = p["type"]; at = t0 + p.get("start", 0)
                if ty in ("motor", "motorcycle", "car", "truck") and (p.get("moveTo") or p.get("engine")):
                    dd = (p.get("end") or d) - p.get("start", 0); cam = np.array((v.get("camera") or {}).get("pos") or [0, 1.5, 5.5], float); a = np.array(p.get("pos") or [0, 0, 0], float); z = np.array(p.get("moveTo") or a, float); q = np.linspace(0, 1, 50)[:, None]; P = a + (z - a) * q; D = np.linalg.norm(P - cam, axis=1); add(fx("engine", r, d=dd, dist=D, base=52 if "motor" in ty else 38), at, 1.5, float((a[0] + z[0]) / 12))
                if ty == "drone": add(fx("drone", r, d=d), t0, 1)
                for q in p.get("opens") or []: add(fx("door", r), t0 + q[0], .9, 0, True)
                if ty == "clock" and inside: [add(fx("tick", r), t0 + q, .5, .3, True) for q in range(int(d) + 1)]
                if ty == "cat" and r.random() < .5: add(fx("meow", r), t0 + r.uniform(.2, max(.3, d - .8)), .6, .3)
                if ty == "campfire": cache.setdefault("fire", amb("fire")); add(edges(loop(cache["fire"], i1 - i0), .15, .15), t0, 1)
            if v.get("set") == "savanna" and v.get("time") == "dusk" and v.get("camp") is not False: cache.setdefault("fire", amb("fire")); add(edges(loop(cache["fire"], i1 - i0), .15, .15), t0, .8)
            if v.get("set") in ("village", "warung", "city") and v.get("traffic") is not False: vv = 8; L = 3.6; add(fx("engine", r, d=min(d, L), dist=np.abs(np.linspace(-14, 14, 60)) + 6, base=50), t0 + r.uniform(0, max(.01, d - L)), .9, r.uniform(-.6, .6))
            # ---- camera emphasis
            c = v.get("camera") or {}; mv = c.get("moves") or c.get("move") or []
            for m in mv if isinstance(mv, list) else [mv]:
                if isinstance(m, dict) and m.get("type") in ("punch", "whip"): add(fx("whoosh", r, d=.34), t0 + m.get("at", 0) - .1, .9); m["type"] == "punch" and add(fx("hit", r), t0 + m.get("at", 0) + .03, .5)
                if isinstance(m, dict) and m.get("type") == "shake": add(fx("hit", r), t0 + m.get("at", 0), .9)
            # ---- close-ups
            if ins:
                ty = ins["type"]
                if ty == "chat":
                    for m in ins.get("messages", []):
                        a = m.get("at", 0)
                        if m.get("day") or a <= 0: continue
                        if m.get("me"): [add(fx("key", r), t0 + a - 1.25 + q * .1 + r.uniform(0, .04), .8) for q in range(11)]; add(fx("send", r), t0 + a, 1)
                        else: add(fx("ding", r), t0 + a, .9)
                if ty == "call":
                    an, en = ins.get("answered", 1e9), ins.get("ended", 1e9); q = .3
                    while q < min(d, an, en) - .3: add(fx("ring" if ins.get("incoming") else "ringback", r), t0 + q, .9); ins.get("incoming") and add(fx("buzz", r), t0 + q, .8); q += 2.0 if ins.get("incoming") else 2.4
                    for q in (an, en): q < d and add(fx("pick", r), t0 + q, 1.2)
                if ty in ("comments", "feed"): [add(fx("tick", r), t0 + c2.get("at", .3 + i * .5), 1.3) or (c2.get("mark") is not None and add(fx("pen", r, d=.45), t0 + c2["mark"], 1.3)) for i, c2 in enumerate(ins.get("comments", []))]
                if ty == "search": [add(fx("key", r), t0 + .4 + i / 14, .8) for i in range(len(ins.get("query", "")))]
                if ty == "calendar": [(add(fx("pen", r, d=.18), t0 + m.get("at", 0), 1.7), add(fx("pen", r, d=.18), t0 + m.get("at", 0) + .22, 1.7)) for m in ins.get("marks", []) if m.get("mark")]
                if ty == "document": add(fx("paper", r), t0, .8); [add(fx("pen", r, d=min(1.4, sum(len(str(c3)) for c3 in row) / 30)), t0 + ins.get("rowTimes", [0] * 99)[i], 1.5) for i, row in enumerate(ins.get("rows", [])) if i < len(ins.get("rowTimes") or []) and ins["rowTimes"][i] > 0]
                if ty == "note": add(fx("paper", r), t0, .8); add(fx("pen", r, d=max(.3, len(ins.get("text", "")) / ins.get("cps", 22))), t0 + .35, 1.4)
                if ty == "photo": add(fx("shutter", r), t0, 1.2); add(fx("paper", r), t0 + .05, .7)
                if ty == "news": cache.setdefault("tv", amb("tv")); add(edges(loop(cache["tv"], i1 - i0)), t0, 1.4); add(fx("ding", r), t0, .7)
                if ty == "title": add(fx("hit", r), t0 + .05, .7)
                if ty == "map":
                    add(fx("whoosh", r, d=1.2), t0, .8); k = len(ins.get("places", [])); du = (ins.get("routes") or [{}])[0].get("dur") or d * .72
                    for i in range(k): add(fx("pop", r), t0 + (ins["places"][i].get("at") or .2 + du * (i / max(1, k - 1)) * .95), 1.2)
        for q in s.get("stamps") or ([s["stamp"]] if s.get("stamp") else []): add(fx("stamp", r), t0 + q.get("at", 0) + .1, 1)
        if s.get("caption"): add(fx("hit", r), t0 + s["caption"].get("at", 0) + .1, .28)
        for h in s.get("highlights") or []: add(fx("pen", r, d=.38), t0 + h.get("at", 0), 1.6)
        if s.get("thunder") or (s.get("time") == "rain" and si % 3 == 0): add(fx("thunder", r), t0 + min(.6, d / 3), .7)
        for e in s.get("sfx") or []:
            x = load(path(e["file"])) if "file" in e else fx(e["type"], r, **({"surface": e["surface"]} if "surface" in e else {}), **({"d": e["d"]} if "d" in e else {}))
            for q in range(e.get("repeat", 1)): add(x, t0 + e.get("at", 0) + q * e.get("every", .8), e.get("gain", 1), e.get("pan", 0))
        if s.get("_vo"): x = load(s["_vo"]); put(vo, x / (np.abs(x).max() + 1e-9) * .85, t0 + .25)
    # ---- music
    if st.get("music") or os.path.splitext(str(mus))[1]: x = load(path(st.get("music") or mus)); m = loop(x, n) if 0 < len(x) < n else np.pad(x, (0, max(0, n - len(x))))[:n]; m = m / (np.sqrt(np.mean(m ** 2)) + 1e-9) * .1
    else: m = music(mus, total, o)[:n]; m = np.pad(m, (0, n - len(m))); m = m / (np.sqrt(np.mean(m ** 2)) + 1e-9) * .1 if mus != "none" else m
    k = int(.5 * SR); ker = np.hanning(k) / np.hanning(k).sum(); sm = lambda x: conv(np.pad(x, k, mode="edge"), ker)[k + k // 2:][:n]; g = sm(vol) * (1 - .22 * sm(talk)); 
    if vo.any(): e = sm(np.abs(vo)); g *= 1 - .62 * np.clip(e / (np.percentile(e[e > 1e-4], 70) + 1e-9), 0, 1); dry *= .7; A *= .7
    f = min(n // 4, int(1.2 * SR)); fade = np.ones(n); fade[-f:] = np.linspace(1, 0, f) ** 1.3; fade[:int(.05 * SR)] = np.linspace(0, 1, int(.05 * SR)); r = rng("ir"); ir = r.standard_normal(int(.42 * SR)) * np.exp(-T(.42) / .085); ir = band(ir, 250, 4200); ir /= np.sqrt((ir ** 2).sum())
    if wet.any(): dry += wet; dry += np.stack([conv(wet[0], ir)[:n], conv(wet[1], np.roll(ir, 211))[:n]]) * .3
    ml = m * g * o.get("musicVolume", .7); dl = 420; mr = np.roll(ml, dl) * .5 + ml * .5; mix = np.stack([ml, mr]) + A * 1.9 * o.get("ambienceVolume", 1) + dry * 1.25 * o.get("sfxVolume", 1) + vo * 1.0; mix *= fade
    lv = np.sqrt(np.mean(mix ** 2)) + 1e-9; mix *= min(.135 / lv, 4); mix = np.tanh(mix * 1.05) * .93; mix -= mix.mean(axis=1, keepdims=True)
    with wave.open(dst, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix.T, -1, 1) * 32767).astype("<i2").tobytes())
    print(f"sound: {total:.1f} s, music {mus if not st.get('music') else 'file'}, peak {np.abs(mix).max():.2f}")


if __name__ == "__main__": main(sys.argv[1], sys.argv[2])
