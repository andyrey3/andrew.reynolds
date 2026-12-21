"""Build the soundtrack: narration + generated music (ducked) + code-made SFX, then mux with the frames.

  python3 audio/mix.py     -> build/mix.wav and out/blocky-chickens-10s.mp4
Music and most effects come from the aiTrends 2D studio kit (procedural, no downloads); clucks and the
stampede rumble are synthesized here. Cue times are read from build/timings.json so they follow the voice.
"""
import glob, json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

KIT = glob.glob(os.path.expanduser("~/.claude/plugins/synced/*/aitrends-2d-studio/skills/make-2d-video/kit"))[0]
sys.path.insert(0, os.path.join(KIT, "audio"))
from dsp import SR, secs, t_axis, noise, lp, bp, env_adsr, stereo, db, place, write_wav, rng, rms_db  # noqa: E402
import music, sfx  # noqa: E402
from mix import envelope  # noqa: E402

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(os.path.join(HERE, "build/timings.json"))); L = T["lines"]; TOTAL = T["total"]
word = lambda l, w: L[l]["words"][w]["t"]
CUT = [0] + [L[i]["start"] - 0.1 for i in range(1, 5)] + [TOTAL]
T_THROW = word(3, 0) + 0.3

def fx(name, **kw): return sfx.LIB[name]["fn"](**kw)

def cluck(seed, pitch=1.0):
    r = rng(seed); n = secs(0.09 + 0.05 * r.random()); t = t_axis(n)
    f = 780 * pitch * (1.15 - 0.45 * t / t[-1]); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sign(np.sin(ph)) * 0.45 + np.sin(2 * ph) * 0.35) * env_adsr(n, a=0.004, d=0.07, s=0.0, r=0.02)
    return stereo(bp(x.astype(np.float32), 450, 3200), pan=float(r.uniform(-0.7, 0.7)))

def main():
    n = secs(TOTAL); out = np.zeros((n, 2), np.float32)
    vo, vsr = sf.read(os.path.join(HERE, "build/vo.wav"), dtype="float32")
    vo = resample_poly(vo, SR // 100, vsr // 100).astype(np.float32)[:n]
    vo = np.pad(vo, (0, n - len(vo))); vo2 = np.stack([vo, vo], 1)

    m = music.render_section("playful", 0.85, TOTAL + 0.5, seed=4)[:n]
    m *= db(-17 - rms_db(m)); m[: secs(0.04)] *= np.linspace(0, 1, secs(0.04))[:, None]
    m[-secs(0.7):] *= np.linspace(1, 0, secs(0.7))[:, None]
    duck = 1 - 0.6 * envelope(vo2)[:, None]                # ~ -8 dB under the voice
    out += m * duck

    cues = []
    for i, w in enumerate([0, 3, 4]): cues.append((word(0, w) - 0.02, fx("pop", pitch=1 + 0.15 * i), -8))
    for c in CUT[1:5]: cues.append((c - 0.18, fx("whoosh", dur=0.45, seed=int(c * 10)), -15))
    for at in [word(1, 2), word(2, 4), word(3, 0) + 0.05]:
        cues += [(at, fx("hit", dur=0.5), -10), (at, fx("pop", pitch=0.8), -9)]
    cues.append((CUT[2], fx("hit", dur=0.6, pitch=0.7), -9))
    cues.append((T_THROW - 0.08, fx("swish", dur=0.35), -5))
    r = rng(3)
    for k in range(14): cues.append((T_THROW + 0.65 + r.random() * 0.6, fx("tick", pitch=1.6 + r.random()), -20))
    for i, at in enumerate([word(4, 0) - 0.05, word(4, 0) + 0.22, word(4, 1) + 0.05]):
        cues.append((at, fx("ding", dur=1.2, pitch=[1.0, 1.26, 1.5][i]), -13))
    for k in range(34):                                    # stampede clucks
        cues.append((CUT[1] - 0.2 + r.random() * (T_THROW - CUT[1] + 0.8), cluck(100 + k, 0.85 + 0.4 * r.random()), -19 + 4 * r.random()))
    for k in range(10):                                    # happy pecking
        cues.append((CUT[4] + r.random() * 1.3, cluck(200 + k, 1.2 + 0.3 * r.random()), -22))
    for at, x, g in cues: place(out, x, secs(at), db(g))

    a, b = secs(CUT[1] - 0.3), secs(T_THROW + 1.2)          # rumble of 100 chickens running
    rum = lp(noise(b - a, seed=9, color="brown"), 220); rum = stereo(rum / (np.abs(rum).max() + 1e-9))
    rum *= np.sin(np.linspace(0, np.pi, b - a))[:, None] ** 0.5
    place(out, rum, a, db(-20))

    out += vo2 * db(-1.5)
    out = np.tanh(out * 1.15) / np.tanh(1.15)
    out *= db(-1) / np.abs(out).max()
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    write_wav(os.path.join(HERE, "build/mix.wav"), out)
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(HERE, "build/frames.mp4"), "-i", os.path.join(HERE, "build/mix.wav"),
                           "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
                           os.path.join(HERE, "out/blocky-chickens-10s.mp4")])
    print("wrote out/blocky-chickens-10s.mp4")

if __name__ == "__main__":
    main()
