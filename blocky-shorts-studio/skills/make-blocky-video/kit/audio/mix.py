"""Build the soundtrack from story.json and mux it with the frames.

  python3 audio/mix.py     -> build/mix.wav and out/<slug>.mp4
Formula cues are automatic: a pop on each title line, a whoosh before every cut, a hit + pop on every stamp,
three rising dings on the stars. Story cues come from story.json "sfx" (see SKILL.md). Music sits at
story.json music.db (RMS dBFS, default -21) and ducks about 8 dB under the voice. In the head-fake pause (before a
"fake-snap" line) the music drops away and slams back in on the snap. Master: soft clip, peak -1 dBFS.
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sound import SR, secs, db, rng, rms_db, place, write_wav, music, follow, LIB  # noqa: E402

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = json.load(open(os.path.join(HERE, "story.json"), encoding="utf-8"))
T = json.load(open(os.path.join(HERE, "build/timings.json"))); L = T["lines"]; TOTAL = T["total"]
word = lambda l, w: L[l]["words"][w]["t"]
CUT = [0] + [L[i]["start"] - 0.1 for i in range(1, len(L))] + [TOTAL]
def at(a): return (CUT[a["cut"]] if "cut" in a else word(a["line"], a.get("word", 0))) + a.get("plus", 0)

def main():
    n = secs(TOTAL); out = np.zeros((n, 2), np.float32)
    vo, vsr = sf.read(os.path.join(HERE, "build/vo.wav"), dtype="float32")
    vo = resample_poly(vo, SR // 100, vsr // 100).astype(np.float32)[:n]; vo = np.pad(vo, (0, n - len(vo)))

    M = dict(S.get("music", {})); level = M.pop("db", -21)
    m = music(TOTAL + 0.5, **M)[:n]; m *= db(level - rms_db(m))
    m[: secs(0.04)] *= np.linspace(0, 1, secs(0.04))[:, None]; m[-secs(0.7):] *= np.linspace(1, 0, secs(0.7))[:, None]
    g = 1 - 0.6 * follow(vo)
    for k, l in enumerate(L):  # head-fake pause: music falls to -14 dB, back on the snap
        if l.get("beat") == "fake-snap" and k:
            a, b = secs(L[k - 1]["end"] + 0.05), secs(l["start"] - 0.03); r = secs(0.12)
            if b > a + r:
                dip = np.ones(n, np.float32); dip[a:b] = 0.2; dip[a:a + r] = np.linspace(1, 0.2, r)
                dip[b:b + secs(0.03)] = np.linspace(0.2, 1, secs(0.03)); g *= dip
    out += m * g[:, None]

    cues = [(word(0, l["word"]) - 0.02, LIB["pop"](pitch=1 + 0.15 * i), -8) for i, l in enumerate(S["title"])]
    cues += [(c - 0.18, LIB["whoosh"](seed=int(c * 10)), -15) for c in CUT[1:-1]]
    for s in S.get("stamps", []):
        t = word(s["line"], s["word"]) + s.get("plus", 0); cues += [(t, LIB["hit"](), -10), (t, LIB["pop"](pitch=0.8), -9)]
    if S.get("stars"):
        sl = S["stars"]["line"]; w1 = min(1, len(L[sl]["words"]) - 1)
        for i, t in enumerate([word(sl, 0) - 0.05, word(sl, 0) + 0.22, word(sl, w1) + 0.05]): cues.append((t, LIB["ding"](pitch=[1, 1.26, 1.5][i]), -13))
    r = rng(3)
    for k, c in enumerate(S.get("sfx", [])):
        count = c.get("count", 1)
        for j in range(count):
            kw = {"pitch": c.get("pitch", 1) + c.get("jitter", 0) * r.random(), "seed": 100 * k + j}
            if "dur" in c: kw["dur"] = c["dur"]
            t = at(c["at"]) + (j * c["step"] if "step" in c else r.random() * c.get("spread", 0) if count > 1 else 0)
            cues.append((t, LIB[c["name"]](**kw), c.get("gain", -12) + c.get("gainJitter", 0) * r.random()))
    for t, x, g in cues: place(out, x, secs(t), db(g))

    out += np.stack([vo, vo], 1) * db(-1.5)
    out = np.tanh(out * 1.15) / np.tanh(1.15); out *= db(-1) / np.abs(out).max()
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True); write_wav(os.path.join(HERE, "build/mix.wav"), out)
    dst = os.path.join(HERE, "out", f'{S.get("slug", "blocky-short")}.mp4')
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(HERE, "build/frames.mp4"), "-i", os.path.join(HERE, "build/mix.wav"),
                           "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", dst])
    print(f"wrote {os.path.relpath(dst, HERE)}")

if __name__ == "__main__":
    main()
