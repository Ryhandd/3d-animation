#!/usr/bin/env python3
"""Sound design for 3d-animation stories.

Builds one stereo WAV the length of the video:
  * music bed   - story.music (any file ffmpeg reads) looped, or a generated eerie
                  music-box waltz (melody of "Daisy Bell", 1892, public domain) over a low drone
  * ambience    - wind outdoors, room tone indoors, crickets at night
  * sfx         - bubble pop, footsteps while walking, phone ping, pen strokes, paper
  * voice-over  - optional, from scene._vo files made by render.mjs (edge-tts)
Only numpy and ffmpeg are needed.
"""
import json, subprocess, sys, wave
import numpy as np

SR = 44100


def load_audio(path, seconds=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / r)


def tone(f, dur, r=0.9, harm=((1, 1), (2, 0.35), (3, 0.12), (4.2, 0.06))):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f * h * t) for h, a in harm)
    return s * env(n, 0.003, r)




def lp_fast(x, width):
    # moving-average low-pass (fast, numpy only)
    if width <= 1: return x
    c = np.cumsum(np.concatenate([[0], x]))
    y = (c[width:] - c[:-width]) / width
    return np.concatenate([y, np.full(width - 1, y[-1] if len(y) else 0)])


def echo(x, delay=0.31, fb=0.42, taps=5):
    y = x.copy(); d = int(delay * SR)
    for i in range(1, taps + 1):
        g = fb ** i
        if d * i >= len(x): break
        y[d * i:] += x[:-d * i] * g
    return y


NOTE = {n: 440 * 2 ** ((i - 9) / 12) for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def hz(name):
    return NOTE[name[:-1]] * 2 ** (int(name[-1]) - 4)


# Daisy Bell (Harry Dacre, 1892) - public domain melody, 3/4, in beats
DAISY = [("G5", 3), ("E5", 3), ("C5", 3), ("G4", 3), ("A4", 1), ("B4", 1), ("C5", 1), ("A4", 2), ("C5", 1), ("G4", 6),
         ("D5", 3), ("G5", 3), ("E5", 3), ("C5", 3), ("A4", 1), ("B4", 1), ("C5", 1), ("D5", 2), ("E5", 1), ("D5", 6),
         ("E5", 1), ("F5", 1), ("E5", 1), ("D5", 2), ("G5", 1), ("E5", 1), ("D5", 1), ("C5", 4), ("D5", 1), ("E5", 2), ("C5", 1), ("A4", 2), ("C5", 1), ("A4", 1), ("G4", 4),
         ("G4", 1), ("C5", 2), ("E5", 1), ("D5", 2), ("G4", 1), ("C5", 2), ("E5", 1), ("D5", 1), ("E5", 1), ("F5", 1), ("G5", 1), ("E5", 1), ("C5", 1), ("D5", 2), ("G4", 1), ("C5", 6)]


def music_box(total, beat=0.5, transpose=-5, seed=3):
    rng = np.random.default_rng(seed)
    loop_beats = sum(b for _, b in DAISY); loop = loop_beats * beat
    out = np.zeros(int((total + 4) * SR))
    t = 0.0
    while t < total:
        for name, b in DAISY:
            f = hz(name) * 2 ** (transpose / 12) * (1 + rng.normal(0, 0.0025))  # slightly out of tune
            n = tone(f, min(3.5, b * beat + 1.6), r=0.75)
            i = int(t * SR); out[i:i + len(n)] += n[: len(out) - i] * 0.22
            if b >= 3:  # soft low accompaniment on long notes
                acc = tone(f / 2, b * beat + 1.0, r=1.2, harm=((1, 1), (2, 0.2))) * 0.08
                out[i:i + len(acc)] += acc[: len(out) - i]
            t += b * beat
            if t >= total: break
        t += beat * 3  # breath between loops
    out = echo(out[: int(total * SR)], 0.37, 0.45, 6)
    # wobble (old tape)
    tt = np.arange(len(out)) / SR
    out *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * tt)
    return out


def lofi(total, bpm=78):
    """Warm chord plucks + soft kick/hat, for light or everyday stories."""
    beat = 60 / bpm; n = int((total + 3) * SR); out = np.zeros(n); rng = np.random.default_rng(5)
    prog = [["C4", "E4", "G4", "B4"], ["A3", "C4", "E4", "G4"], ["F3", "A3", "C4", "E4"], ["G3", "B3", "D4", "F4"]]
    t = 0.0; bar = 0
    while t < total:
        chord = prog[bar % 4]
        for k in range(4):
            for j, nm in enumerate(chord):
                f = hz(nm) * (1 + rng.normal(0, 0.002)); c = tone(f, beat * 1.6, r=0.5, harm=((1, 1), (2, 0.25), (3, 0.05))) * 0.07
                i = int((t + k * beat + j * 0.012) * SR); out[i:i + len(c)] += c[: n - i]
            bass = tone(hz(chord[0]) / 2, beat * 0.9, r=0.35, harm=((1, 1), (2, 0.3))) * 0.16
            i = int((t + k * beat) * SR); out[i:i + len(bass)] += bass[: n - i]
            kick_n = int(0.18 * SR); kt = np.arange(kick_n) / SR
            kick = np.sin(2 * np.pi * (50 + 90 * np.exp(-kt * 30)) * kt) * env(kick_n, 0.002, 0.08) * 0.25
            if k in (0, 2): out[i:i + kick_n] += kick[: n - i]
            hat = (rng.normal(0, 1, int(0.04 * SR)) - lp_fast(rng.normal(0, 1, int(0.04 * SR)), 4)) * env(int(0.04 * SR), 0.001, 0.012) * 0.04
            j2 = int((t + k * beat + beat / 2) * SR); out[j2:j2 + len(hat)] += hat[: n - j2]
        t += 4 * beat; bar += 1
    return lp_fast(out, 3)[: int(total * SR)]


def drone(total):
    n = int(total * SR); t = np.arange(n) / SR
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.05 * t)
    s = (np.sin(2 * np.pi * 55 * t) * 0.5 + np.sin(2 * np.pi * 82.4 * t + 1) * 0.3 + np.sin(2 * np.pi * 110.3 * t) * 0.15) * lfo
    return s * 0.07


def noise(n, rng):
    return rng.normal(0, 1, n).astype(np.float64)


def ambience(kind, n, rng):
    t = np.arange(n) / SR
    if kind == "room":
        return lp_fast(noise(n, rng), 60) * 0.05 + np.sin(2 * np.pi * 50 * t) * 0.004
    if kind == "night":
        base = lp_fast(noise(n, rng), 120) * 0.08
        chirp = np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 28 * t) > 0.6) * (np.sin(2 * np.pi * 0.7 * t) > 0.2) * 0.012
        return base + chirp
    # wind
    w = lp_fast(noise(n, rng), 40); gust = 0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t + rng.uniform(0, 6)) ** 2
    return w * gust * 0.14


def sfx_pop(rng):
    n = int(0.07 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (700 + 900 * t / 0.07) * t) * env(n, 0.002, 0.02) * 0.18


def sfx_step(rng, soft=False):
    n = int(0.09 * SR)
    return lp_fast(noise(n, rng), 18 if soft else 10) * env(n, 0.002, 0.025) * (0.35 if soft else 0.5)


def sfx_ping(rng):
    return (tone(1318, 0.6, 0.18) + np.concatenate([np.zeros(int(0.12 * SR)), tone(1760, 0.5, 0.15)])[: int(0.6 * SR)]) * 0.16


def sfx_pen(rng):
    n = int(0.22 * SR); x = noise(n, rng) - lp_fast(noise(n, rng), 8)
    return x * env(n, 0.01, 0.12) * 0.12


def place(buf, clip, t, gain=1.0):
    i = int(t * SR)
    if i >= len(buf): return
    j = min(len(buf), i + len(clip)); buf[i:j] += clip[: j - i] * gain


def main(story_path, out_path):
    story = json.load(open(story_path))
    scenes = story["scenes"]
    total = sum(s["duration"] for s in scenes)
    n = int(total * SR) + 1
    rng = np.random.default_rng(7)
    snd = story.get("sound", {})

    # music bed
    if story.get("music"):
        m = load_audio(story["music"])
        reps = int(np.ceil(n / max(1, len(m))))
        music = np.tile(m, reps)[:n]
    elif snd.get("music", "musicbox") == "none":
        music = np.zeros(n)
    elif snd.get("music") == "lofi":
        music = lofi(total, snd.get("bpm", 78))
        music = music[:n] if len(music) >= n else np.pad(music, (0, n - len(music)))
    else:
        music = music_box(total, beat=snd.get("beat", 0.5)) + drone(total)
        music = music[:n] if len(music) >= n else np.pad(music, (0, n - len(music)))
    music *= snd.get("musicVolume", 0.8)

    amb = np.zeros(n); sfx = np.zeros(n); vo = np.zeros(n)
    t0 = 0.0
    for s in scenes:
        d = s["duration"]; i0 = int(t0 * SR); i1 = min(n, int((t0 + d) * SR))
        kind = s.get("ambience") or ("room" if s.get("set") in ("office", "room") else "night" if s.get("time") == "night" else "wind")
        if not s.get("insert") or s.get("ambience"):
            a = ambience(kind, i1 - i0, rng)
            fade = np.minimum(1, np.minimum(np.arange(i1 - i0), np.arange(i1 - i0)[::-1]) / (0.08 * SR))
            amb[i0:i1] += a * fade
        for b in s.get("bubbles", []):
            place(sfx, sfx_pop(rng), t0 + b.get("at", 0))
        for c in s.get("characters", []):
            if c.get("walkTo"):
                w0, w1 = c.get("walkStart", 0), c.get("walkEnd", d)
                step = 1 / ((c.get("speed", 7)) / np.pi)
                tt = w0
                while tt < w1:
                    place(sfx, sfx_step(rng, s.get("set") not in ("office", "room")), t0 + tt, 0.8)
                    tt += step
        ins = s.get("insert") or {}
        if ins.get("type") == "chat":
            for m in ins.get("messages", []):
                if not m.get("day"): place(sfx, sfx_ping(rng), t0 + m.get("at", 0))
        if ins.get("type") == "calendar":
            for m in ins.get("marks", []):
                place(sfx, sfx_pen(rng), t0 + m.get("at", 0)); place(sfx, sfx_pen(rng), t0 + m.get("at", 0) + 0.22)
        if ins.get("type") == "document":
            for tt in ins.get("rowTimes", []):
                if tt > 0: place(sfx, sfx_pen(rng), t0 + tt, 0.8)
        for e in s.get("sfx", []):  # custom one-shots: {"type": "pop|step|ping|pen", "at": sec} or {"file": path, "at": sec}
            if "file" in e:
                place(sfx, load_audio(e["file"]), t0 + e.get("at", 0), e.get("gain", 1))
            else:
                fn = {"pop": sfx_pop, "step": sfx_step, "ping": sfx_ping, "pen": sfx_pen}.get(e.get("type"))
                if fn: place(sfx, fn(rng), t0 + e.get("at", 0), e.get("gain", 1))
        if s.get("_vo"):
            place(vo, load_audio(s["_vo"]), t0 + 0.25)
        t0 += d

    duck = 1.0
    if np.any(vo):
        e = lp_fast(np.abs(vo), int(0.3 * SR)); duck = 1 - 0.55 * np.clip(e / (e.max() + 1e-9) * 4, 0, 1)
    mix = music * duck * 0.9 + amb * snd.get("ambienceVolume", 1.0) + sfx * snd.get("sfxVolume", 1.0) + vo * 1.0
    peak = np.max(np.abs(mix)) + 1e-9
    mix = np.tanh(mix / peak * 1.2) * 0.89
    # gentle stereo widening: tiny delay on right channel for the music bed
    d = int(0.012 * SR)
    left = mix; right = np.concatenate([mix[:d], mix[:-d]]) * 0.6 + mix * 0.4
    st = np.stack([left, right], 1)
    pcm = (np.clip(st, -1, 1) * 32767).astype("<i2")
    with wave.open(out_path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(f"audio: {total:.1f} s -> {out_path}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
