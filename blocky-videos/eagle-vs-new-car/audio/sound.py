"""Sound kit for Blocky Shorts: a bouncy music bed and cartoon effects, made in code (numpy + scipy, no downloads).

Effects (all stereo, 48 kHz, peak-normalised; call LIB[name](pitch=..., seed=..., dur=...)):
  pop     short rising blip: title lines, small reveals
  whoosh  airy sweep: before every cut
  hit     punchy thump + click: stamp slams, dramatic zooms (pitch < 1 = heavier)
  swish   fast bright swipe: throws, swings, quick arm moves
  tick    tiny click: things landing, counters
  ding    bell: stars, wins, "correct"
  cluck   chicken cluck (pitch ~0.8-1.5); a crowd = many clucks spread over time
  rumble  low stampede / engine bed (use dur)
  boing   cartoon spring: jumps, bounces, pratfalls
  bang    gunshot / cannon crack (a burst = count with a fixed "step"); pitch < 1 = bigger
  splat   wet splat: things hitting, landing, getting messy
  coo     pigeon / bird coo (pitch 0.35 = giant boss bird); a flock = many coos spread over time
  flap    wing flapping bed (use dur)
"""
import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
def secs(s): return int(round(s * SR))
def db(x): return 10 ** (x / 20)
def rng(seed): return np.random.default_rng(seed)
def rms_db(x): return 10 * np.log10(np.mean(np.square(x)) + 1e-12)

def _filt(x, kind, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype=kind, fs=SR, output="sos"), x, axis=0).astype(np.float32)
def lp(x, f): return _filt(x, "lowpass", f)
def hp(x, f): return _filt(x, "highpass", f)
def bp(x, lo, hi): return _filt(x, "bandpass", [lo, hi])

def noise(n, seed=0, brown=False):
    x = rng(seed).standard_normal(n).astype(np.float32)
    if brown: x = hp(np.cumsum(x).astype(np.float32), 20)
    return x / (np.abs(x).max() + 1e-9)
def env(n, a=0.005, tau=0.1):
    """fast linear attack, then exponential decay with time constant tau (s)"""
    e = np.exp(-np.arange(n) / SR / tau); k = max(1, min(n, secs(a))); e[:k] *= np.linspace(0, 1, k)
    return e.astype(np.float32)
def phase(freq, n):
    return np.cumsum(2 * np.pi * np.broadcast_to(np.asarray(freq, np.float64), (n,)) / SR)
def stereo(x, pan=0.0):
    a = (pan + 1) * np.pi / 4
    return (np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414).astype(np.float32)
def norm(x, peak=-1.0): return (x / (np.abs(x).max() + 1e-9) * db(peak)).astype(np.float32)
def place(dst, src, at, gain=1.0):
    """add src into dst starting at sample `at`, clipped to bounds"""
    if at >= len(dst) or at + len(src) <= 0: return
    s0, d0 = max(0, -at), max(0, at); n = min(len(src) - s0, len(dst) - d0)
    dst[d0:d0 + n] += src[s0:s0 + n] * gain
def write_wav(path, x): sf.write(path, np.clip(x, -1, 1), SR, subtype="PCM_16")

# ---------- effects ----------
def pop(pitch=1.0, seed=0, **_):
    n = secs(0.12); return stereo(norm(np.sin(phase(np.linspace(380, 900, n) * pitch, n)) * env(n, 0.002, 0.035)))
def whoosh(dur=0.45, seed=0, **_):
    n = secs(dur); x = noise(n, seed); t = np.linspace(0, 1, n)
    return stereo(norm((bp(x, 300, 1200) * (1 - t) + bp(x, 1500, 6000) * t) * np.sin(np.pi * t) ** 2))
def hit(dur=0.5, pitch=1.0, seed=0, **_):
    n = secs(dur); body = np.sin(phase(np.geomspace(140 * pitch, 45 * pitch, n), n)) * env(n, 0.001, 0.12)
    return stereo(norm(body + 0.5 * hp(noise(n, seed), 2000) * env(n, 0.0005, 0.012)))
def swish(dur=0.35, seed=0, **_):
    n = secs(dur); x = noise(n, seed); t = np.linspace(0, 1, n)
    return stereo(norm((bp(x, 800, 3000) * (1 - t) + bp(x, 3000, 9000) * t) * np.sin(np.pi * t) ** 1.5))
def tick(pitch=1.0, seed=0, **_):
    n = secs(0.05); y = np.sin(phase(2200 * pitch, n)) * env(n, 0.0005, 0.008) + 0.3 * hp(noise(n, seed), 3000) * env(n, 0.0003, 0.004)
    return stereo(norm(y), pan=float(rng(seed).uniform(-0.6, 0.6)))
def ding(pitch=1.0, dur=1.2, **_):
    n = secs(dur); f = 1046.5 * pitch
    return stereo(norm(sum(a * np.sin(phase(f * m, n)) * env(n, 0.002, dur * d) for m, a, d in [(1, 1, 0.35), (2.76, 0.4, 0.15), (5.4, 0.2, 0.07)])))
def cluck(pitch=1.0, seed=0, **_):
    r = rng(seed); n = secs(0.09 + 0.05 * r.random()); t = np.linspace(0, 1, n); ph = phase(780 * pitch * (1.15 - 0.45 * t), n)
    x = (np.sign(np.sin(ph)) * 0.45 + np.sin(2 * ph) * 0.35) * np.sin(np.pi * t) ** 0.6 * np.exp(-3 * t)
    return stereo(norm(bp(x.astype(np.float32), 450, 3200)), pan=float(r.uniform(-0.7, 0.7)))
def rumble(dur=5.0, seed=9, **_):
    n = secs(dur); return stereo(norm(lp(noise(n, seed, brown=True), 220) * np.sin(np.linspace(0, np.pi, n)) ** 0.5))
def boing(pitch=1.0, **_):
    n = secs(0.4); t = np.arange(n) / SR; f = 300 * pitch * (1 + 0.6 * np.sin(2 * np.pi * 18 * t) * np.exp(-6 * t))
    return stereo(norm(np.sin(phase(f, n)) * env(n, 0.002, 0.15)))
def bang(pitch=1.0, seed=0, **_):
    n = secs(0.28); crack = hp(noise(n, seed), 1800) * env(n, 0.0003, 0.012)
    body = np.sin(phase(np.geomspace(190 * pitch, 55 * pitch, n), n)) * env(n, 0.001, 0.045)
    return stereo(norm(crack + 0.9 * body + 0.35 * lp(noise(n, seed + 1), 1400) * env(n, 0.002, 0.08)))
def splat(pitch=1.0, seed=0, **_):
    n = secs(0.22); t = np.linspace(0, 1, n)
    wet = bp(noise(n, seed), 250 * pitch, 2200 * pitch) * env(n, 0.001, 0.05) * (1 + 0.6 * np.sin(2 * np.pi * 38 * t))
    return stereo(norm(wet + 0.5 * np.sin(phase(np.geomspace(220 * pitch, 80, n), n)) * env(n, 0.001, 0.04)), pan=float(rng(seed).uniform(-0.5, 0.5)))
def coo(pitch=1.0, dur=0.5, seed=0, **_):
    n = secs(dur); t = np.linspace(0, 1, n); f = 330 * pitch * (1 + 0.12 * np.sin(np.pi * t) + 0.03 * np.sin(2 * np.pi * 7 * t * dur))
    x = (np.sin(phase(f, n)) + 0.3 * np.sin(phase(2 * f, n))) * np.sin(np.pi * t) ** 0.7 * (0.75 + 0.25 * np.sin(2 * np.pi * 9 * t * dur))
    return stereo(norm(lp(x.astype(np.float32), 1800)), pan=float(rng(seed).uniform(-0.6, 0.6)))
def flap(dur=1.5, seed=0, **_):
    n = secs(dur); t = np.arange(n) / SR
    return stereo(norm(bp(noise(n, seed), 400, 3500) * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * t)) ** 3 * np.sin(np.pi * t / dur)))
def scream(pitch=1.0, dur=0.9, seed=0, **_):
    """eagle call: a hoarse, falling 'kreee'"""
    n = secs(dur); t = np.linspace(0, 1, n); f = 2500 * pitch * (1.12 - 0.42 * t ** 1.5) * (1 + 0.035 * np.sin(2 * np.pi * 34 * t * dur))
    x = (np.sin(phase(f, n)) + 0.45 * np.sin(phase(2 * f, n)) + 0.2 * np.sin(phase(3 * f, n)) + 0.25 * noise(n, seed)) * np.minimum(1, t / 0.06) * (1 - t) ** 0.7
    y = stereo(norm(bp(x.astype(np.float32), 900 * pitch, min(20000, 9000 * pitch)))); d = secs(0.09); y[d:] += 0.25 * y[:-d]; return y
def honk(pitch=1.0, dur=0.38, seed=0, **_):
    """goose honk: a buzzy two-note bark"""
    n = secs(dur); t = np.linspace(0, 1, n); f = 330 * pitch * np.where(t < 0.35, 1.0, 1.32) * (1 - 0.12 * t)
    x = signal.sawtooth(phase(f, n)) * np.minimum(1, t / 0.04) * (1 - t) ** 0.5
    return stereo(norm(bp(x.astype(np.float32), 500, 2600) + 0.4 * bp(x.astype(np.float32), 900, 1500)))
def siren(dur=3.0, pitch=1.0, **_):
    n = secs(dur); t = np.arange(n) / SR; f = 760 * pitch + 330 * signal.sawtooth(2 * np.pi * 2.6 * t, 0.5)
    return stereo(norm(lp((np.sin(phase(f, n)) + 0.3 * np.sign(np.sin(phase(f, n)))).astype(np.float32), 3000) * np.minimum(1, np.minimum(t / 0.5, (dur - t) / 0.6))))
def skid(dur=0.8, pitch=1.0, seed=0, **_):
    n = secs(dur); t = np.linspace(0, 1, n); f = 1150 * pitch * (1 - 0.18 * t) * (1 + 0.02 * np.sin(2 * np.pi * 41 * t))
    return stereo(norm((np.sin(phase(f, n)) + 0.6 * np.sin(phase(1.51 * f, n)) + 0.8 * bp(noise(n, seed), 900, 3500)) * np.sin(np.pi * t) ** 0.6))
def splash(dur=2.0, seed=0, **_):
    """garden hose / scrubbing bed"""
    n = secs(dur); t = np.arange(n) / SR; return stereo(norm(bp(noise(n, seed), 1200, 7000) * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * t)) * np.minimum(1, np.minimum(t / 0.15, (dur - t) / 0.2))))
def crash(dur=0.9, seed=0, pitch=1.0, **_):
    """wood and brick smashing"""
    n = secs(dur); y = np.zeros(n, np.float32); r = rng(seed)
    for _ in range(14):
        a = int(r.random() ** 2 * n * 0.7); k = min(n - a, secs(0.12)); f = r.uniform(180, 900) * pitch
        y[a:a + k] += (np.sin(phase(f, k)) + 0.8 * noise(k, int(r.integers(1e6)))) * env(k, 0.0005, 0.02) * r.uniform(0.4, 1)
    return stereo(norm(y + 0.8 * lp(noise(n, seed + 5), 900) * env(n, 0.001, 0.08)))
def engine(dur=3.0, pitch=1.0, seed=0, **_):
    n = secs(dur); t = np.arange(n) / SR; x = signal.sawtooth(phase(62 * pitch * (1 + 0.15 * np.minimum(1, t)), n)) + 0.5 * signal.sawtooth(phase(93 * pitch * (1 + 0.15 * np.minimum(1, t)), n))
    return stereo(norm(lp(x.astype(np.float32), 420) * np.minimum(1, np.minimum(t / 0.3, (dur - t) / 0.4))))
LIB = dict(scream=scream, honk=honk, siren=siren, skid=skid, splash=splash, crash=crash, engine=engine, pop=pop, whoosh=whoosh, hit=hit, swish=swish, tick=tick, ding=ding, cluck=cluck, rumble=rumble, boing=boing,
           bang=bang, splat=splat, coo=coo, flap=flap)

# ---------- music: bouncy major-key loop (I-vi-ii-V7), bass, offbeat plucks, kick/clap/hats, bell melody ----------
KEYS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11, "Bb": 10, "Eb": 3, "Ab": 8}
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def music(total, bpm=112, key="C", seed=4, **_):
    n = secs(total); out = np.zeros((n, 2), np.float32); r = rng(seed); beat = 60 / bpm; root = 48 + KEYS[key]
    prog = [(0, [0, 4, 7]), (9, [0, 3, 7]), (2, [0, 3, 7]), (7, [0, 4, 7, 10])]
    kick = norm(np.sin(phase(np.geomspace(150, 45, secs(0.3)), secs(0.3))) * env(secs(0.3), 0.001, 0.09))
    for b in range(int(total / (4 * beat)) + 2):
        deg, chord = prog[b % 4]; t0 = b * 4 * beat
        for q in range(4):
            k = secs(beat * 0.9); m = root - 12 + deg + (12 if q == 2 else 0); ph = phase(hz(m), k)
            place(out, stereo(lp(((np.sin(ph) + 0.3 * np.sign(np.sin(ph))) * env(k, 0.004, 0.18)).astype(np.float32), 900)), secs(t0 + q * beat), db(-8))
            if q % 2 == 0: place(out, stereo(kick), secs(t0 + q * beat), db(-6))
            else: place(out, stereo(norm(bp(noise(secs(0.18), seed + b * 4 + q), 900, 4000) * env(secs(0.18), 0.001, 0.05))), secs(t0 + q * beat), db(-11))
        for e in range(8):
            at = secs(t0 + e * beat / 2)
            place(out, stereo(norm(hp(noise(secs(0.05), b * 8 + e), 7000) * env(secs(0.05), 0.0005, 0.015))), at, db(-16 if e % 2 else -21))
            if e % 2:
                k = secs(beat * 0.5)
                x = sum(signal.sawtooth(phase(hz(root + 12 + deg + c), k)) for c in chord) / len(chord) * env(k, 0.003, 0.08)
                place(out, stereo(lp(x.astype(np.float32), 2600), 0.2), at, db(-10))
            if r.random() < 0.45:
                k = secs(0.6); f = hz(root + 24 + [0, 2, 4, 7, 9][r.integers(5)])
                x = (np.sin(phase(f, k)) + 0.25 * np.sin(phase(3 * f, k))) * env(k, 0.002, 0.25)
                place(out, stereo(x.astype(np.float32), float(r.uniform(-0.4, 0.4))), at, db(-15))
    d = secs(0.11); out[d:] += 0.22 * out[:-d]
    return out

def follow(x, att=0.03, rel=0.45):
    """smoothed level 0..1 of a mono signal (for ducking the music under the voice)"""
    hop = secs(0.01); m = np.abs(x); fr = np.sqrt(np.add.reduceat(m ** 2, np.arange(0, len(m), hop)) / hop)
    lv = np.clip((20 * np.log10(fr + 1e-9) + 50) / 30, 0, 1); out = np.zeros_like(lv); v = 0.0
    a, r = np.exp(-0.01 / att), np.exp(-0.01 / rel)
    for i, s in enumerate(lv):
        v = a * v + (1 - a) * s if s > v else r * v + (1 - r) * s; out[i] = v
    return np.repeat(out, hop)[: len(m)]
