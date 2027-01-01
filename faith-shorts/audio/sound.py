"""Soft sound kit for Faith Shorts, made in code (numpy + scipy, no downloads): felt piano and warm pad music, night rooms, small foley.
Effects are stereo, 48 kHz, peak-normalised: LIB[name](dur=..., pitch=..., seed=...)."""
import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
def secs(s): return int(round(s * SR))
def db(x): return 10 ** (x / 20)
def rng(seed): return np.random.default_rng(seed)
def rms_db(x): return 10 * np.log10(np.mean(np.square(x)) + 1e-12)
def _f(x, kind, f, order=2): return signal.sosfilt(signal.butter(order, f, btype=kind, fs=SR, output="sos"), x, axis=0).astype(np.float32)
def lp(x, f): return _f(x, "lowpass", f)
def hp(x, f): return _f(x, "highpass", f)
def bp(x, lo, hi): return _f(x, "bandpass", [lo, hi])
def noise(n, seed=0): return rng(seed).standard_normal(n).astype(np.float32)
def env(n, a=0.005, tau=0.1):
    e = np.exp(-np.arange(n) / SR / tau); k = max(1, min(n, secs(a))); e[:k] *= np.linspace(0, 1, k); return e.astype(np.float32)
def phase(f, n): return np.cumsum(2 * np.pi * np.broadcast_to(np.asarray(f, np.float64), (n,)) / SR)
def stereo(x, pan=0.0): a = (pan + 1) * np.pi / 4; return (np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414).astype(np.float32)
def norm(x, peak=-1.0): return (x / (np.abs(x).max() + 1e-9) * db(peak)).astype(np.float32)
def place(dst, src, at, gain=1.0):
    if at >= len(dst) or at + len(src) <= 0: return
    s0, d0 = max(0, -at), max(0, at); n = min(len(src) - s0, len(dst) - d0); dst[d0:d0 + n] += src[s0:s0 + n] * gain
def follow(x, a=0.05, r=0.3):
    """0..1 envelope of a mono signal, fast up and slow down"""
    k = secs(0.01); e = np.sqrt(np.mean(x[: len(x) // k * k].reshape(-1, k) ** 2, 1)); e = np.clip(e / (np.percentile(e[e > 1e-4], 70) + 1e-9), 0, 1); o = np.zeros_like(e); v = 0.0
    for i, q in enumerate(e): v += (q - v) * (1 - np.exp(-0.01 / (a if q > v else r))); o[i] = v
    return np.interp(np.arange(len(x)), np.arange(len(o)) * k, o).astype(np.float32)
def reverb(x, sec=2.2, mix=0.3, seed=5):
    n = secs(sec); ir = np.stack([noise(n, seed), noise(n, seed + 1)], 1) * np.exp(-np.arange(n) / SR / (sec / 5))[:, None]; ir = lp(ir, 4200); ir /= np.sqrt((ir ** 2).sum(0))
    w = signal.fftconvolve(x, ir.astype(np.float32), axes=0)[: len(x)].astype(np.float32); return x * (1 - mix) + w * mix * 1.3

# ---------- effects ----------
def whoosh(dur=0.5, seed=0, **_): n = secs(dur); x = noise(n, seed); t = np.linspace(0, 1, n); return stereo(norm((bp(x, 250, 900) * (1 - t) + bp(x, 900, 3200) * t) * np.sin(np.pi * t) ** 2))
def crunch(seed=0, **_):
    r = rng(seed); n = secs(0.3); y = np.zeros(n, np.float32)
    for _ in range(9): a = int(r.random() * n * 0.6); k = secs(0.02); m = min(k, n - a); y[a:a + m] += (bp(noise(k, int(r.integers(1e6))), 900, 5200) * env(k, 0.0005, 0.005))[:m] * r.uniform(0.3, 1)
    return stereo(norm(lp(y, 5000)), -0.3)
def clink(pitch=1.0, **_): n = secs(0.5); return stereo(norm(sum(a * np.sin(phase(f * pitch, n)) * env(n, 0.001, d) for f, a, d in [(2350, 1, 0.07), (3910, 0.5, 0.05), (5630, 0.25, 0.03)])), -0.3)
def buzz(dur=0.45, **_): n = secs(dur); t = np.arange(n) / SR; return stereo(norm(lp((np.sign(np.sin(phase(152, n))) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * t)) * np.minimum(1, np.minimum(t / 0.01, (dur - t) / 0.03))).astype(np.float32), 900)))
def chime(pitch=1.0, **_): n = secs(1.0); y = np.zeros(n); k = secs(0.12); a = n - k; y += np.sin(phase(880 * pitch, n)) * env(n, 0.003, 0.16); y[k:] += (np.sin(phase(1318.5 * pitch, n)) * env(n, 0.003, 0.22))[:a]; return stereo(norm(y))
def ring(dur=1.2, **_):
    n = secs(dur); y = np.zeros(n)
    for i, m in enumerate([76, 79, 83, 79, 76, 79, 83, 86]): a = secs(i * 0.14); k = n - a; y[a:] += (np.sin(phase(440 * 2 ** ((m - 69) / 12), k)) + 0.25 * np.sin(phase(880 * 2 ** ((m - 69) / 12), k))) * env(k, 0.004, 0.13) if k > 0 else 0
    return stereo(norm(y))
def tap(seed=0, pitch=1.0, **_): n = secs(0.05); return stereo(norm(bp(noise(n, seed), 1400 * pitch, 4200 * pitch) * env(n, 0.0005, 0.006)))
def send(**_): n = secs(0.28); return stereo(norm(np.sin(phase(np.geomspace(420, 1150, n), n)) * np.sin(np.linspace(0, np.pi, n)) ** 1.4))
def fire(dur=2.0, seed=0, **_):
    n = secs(dur); t = np.arange(n) / SR; x = lp(noise(n, seed), 420) * 2.2 + bp(noise(n, seed + 1), 500, 3000) * 0.5 * (0.7 + 0.3 * np.sin(2 * np.pi * 11 * t)); x *= np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.35) * (0.55 + 0.9 * np.exp(-t / 0.3))
    r = rng(seed)
    for _ in range(int(dur * 16)): a = int(r.random() * (n - 900)); x[a:a + 900] += hp(noise(900, int(r.integers(1e6))), 2500) * env(900, 0.0003, 0.003) * r.uniform(0.3, 1.2)
    return stereo(norm(x))
def snore(dur=1.3, pitch=1.0, seed=0, **_):
    n = secs(dur); t = np.linspace(0, 1, n); rate = np.sin(phase(31 * pitch, n)); inh = np.sin(np.pi * np.clip(t / 0.5, 0, 1)).clip(0) ** 1.2; exh = np.sin(np.pi * np.clip((t - 0.58) / 0.42, 0, 1)).clip(0) ** 1.2
    return stereo(norm(bp(noise(n, seed), 150 * pitch, 900 * pitch) * np.clip(0.35 + rate, 0, 2) * inh + 0.35 * bp(noise(n, seed + 3), 700, 2600) * exh), float(rng(seed).uniform(-0.5, 0.5)))
def rustle(dur=0.5, seed=0, **_): n = secs(dur); t = np.linspace(0, 1, n); return stereo(norm(bp(noise(n, seed), 1500, 6500) * np.sin(np.pi * t) ** 1.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))))
def sparkle(seed=0, **_):
    n = secs(1.6); y = np.zeros((n, 2), np.float32)
    for i, m in enumerate([81, 86, 90, 93, 98]): k = secs(1.0); place(y, stereo((np.sin(phase(440 * 2 ** ((m - 69) / 12), k)) * env(k, 0.003, 0.22)).astype(np.float32), -0.4 + 0.2 * i), secs(0.07 * i), 0.6)
    return norm(y)
def pop(pitch=1.0, **_): n = secs(0.12); return stereo(norm(np.sin(phase(np.linspace(300, 620, n) * pitch, n)) * env(n, 0.002, 0.035)))
LIB = {f.__name__: f for f in (whoosh, crunch, clink, buzz, chime, ring, tap, send, fire, snore, rustle, sparkle, pop)}

# ---------- places ----------
def room(total, seed=1):                                   # fridge hum and air
    n = secs(total); t = np.arange(n) / SR; x = 0.5 * np.sin(2 * np.pi * 60 * t) + 0.3 * np.sin(2 * np.pi * 120 * t) + 0.12 * np.sin(2 * np.pi * 240 * t); return stereo((x * 0.5 + lp(noise(n, seed), 500) * 1.2).astype(np.float32)) * 0.5
def crickets(total, seed=2):
    n = secs(total); t = np.arange(n) / SR; y = np.zeros((n, 2), np.float32)
    for f, r, p, pan in [(4350, 1.9, 0.1, -0.6), (4720, 1.5, 0.5, 0.6), (4050, 2.3, 0.8, 0.1)]: y += stereo((np.sin(2 * np.pi * f * t) * np.clip(np.sin(2 * np.pi * 29 * t), 0, 1) * (((t * r + p) % 1) < 0.42)).astype(np.float32), pan)
    return y / 3
def wind(total, seed=3): n = secs(total); t = np.arange(n) / SR; return stereo(norm(bp(noise(n, seed), 180, 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t))))
def birds(total, seed=4):
    n = secs(total); r = rng(seed); y = np.zeros((n, 2), np.float32); t = 0.3
    while t < total - 0.5:
        base, pan = r.uniform(2600, 4300), float(r.uniform(-0.8, 0.8))
        for k in range(int(r.integers(2, 6))): m = secs(0.09); place(y, stereo((np.sin(phase(np.linspace(base, base * r.uniform(1.1, 1.45), m), m)) * np.sin(np.linspace(0, np.pi, m))).astype(np.float32), pan), secs(t + k * 0.13), r.uniform(0.4, 1))
        t += r.uniform(0.5, 1.5)
    return y

# ---------- music: felt piano over a warm pad, D major, slow; "lift" (seconds) is where it opens up ----------
def piano(m, dur, vel=1.0):
    n = secs(dur); f = 440 * 2 ** ((m - 69) / 12); x = sum(a * np.sin(phase(f * k * (1 + 0.0004 * k * k), n)) * np.exp(-np.arange(n) / SR * (0.9 + 0.75 * k) * (f / 260) ** 0.35) for k, a in [(1, 1), (2, 0.42), (3, 0.16), (4, 0.07), (5, 0.03)])
    k = secs(0.012); x[:k] *= np.linspace(0, 1, k) ** 1.5; r = secs(0.15); x[-r:] *= np.linspace(1, 0, r); th = lp(noise(secs(0.05), int(m)), 500) * env(secs(0.05), 0.001, 0.012); x[: len(th)] += th * 0.25; return (x * vel).astype(np.float32)
def music(total, lift, bpm=66, seed=3, **_):
    n = secs(total); dry = np.zeros((n, 2), np.float32); pad = np.zeros((n, 2), np.float32); r = rng(seed); bar = 240 / bpm; b8 = bar / 8
    prog = [(38, [57, 62, 66, 69]), (43, [55, 59, 62, 67]), (47, [54, 59, 62, 66]), (45, [57, 61, 64, 69])]; tune = [[78, None, 76, 74], [74, None, 71, None], [73, 74, None, 78], [76, None, None, None]]
    for b in range(int(total / bar) + 1):
        root, ch = prog[b % 4]; t0 = b * bar; up = t0 > lift - 0.5; v = 0.62 if not up else 0.85
        place(dry, stereo(piano(root, bar * 1.1, v), -0.1), secs(t0), 0.5); place(dry, stereo(piano(root + 12, bar, v * 0.7)), secs(t0 + (bar / 2 if not up else b8 * 3)), 0.35)
        pat = [0, 1, 2, 3, 2, 1, 2, 3] if up else [0, None, 1, None, 2, None, 3, None]
        for i, p in enumerate(pat):
            if p is not None: place(dry, stereo(piano(ch[p], bar * 0.7, v * r.uniform(0.75, 1)), 0.15), secs(t0 + i * b8 + r.uniform(0, 0.015)), 0.34)
        if up or b % 8 >= 4:
            for i, m in enumerate(tune[b % 4]):
                if m: place(dry, stereo(piano(m + (12 if up and b % 8 >= 4 and i == 0 else 0), bar * 0.8, v), 0.25), secs(t0 + i * bar / 4 + r.uniform(0, 0.02)), 0.4)
        k = secs(bar * 1.35); e = np.sin(np.linspace(0, np.pi, k)) ** 0.7
        for m in ch[:3] + ([ch[3], ch[0] + 24] if up else []):
            f = 440 * 2 ** ((m - 69) / 12); place(pad, np.stack([sum(np.sin(phase(f * q, k) + 1.3 * s) for q in (1, d, 2.002)) for s, d in ((0, 1.003), (1, 0.997))], 1).astype(np.float32) * e[:, None], secs(t0 - bar * 0.15), 0.03 if up else 0.02)
    return reverb(dry + lp(pad, 1500), 2.8, 0.36)
