"""Build the soundtrack from story.json and mux it with the frames.

  python3 audio/mix.py     -> build/mix.wav and out/<slug>.mp4   (--sound-only: just build/mix.wav)
Formula cues are automatic: a pop on each title line, a whoosh before every scene, a soft swipe on cuts inside a scene, a hit + pop on
every stamp. Story cues come from story.json "sfx" and are timed to spoken words. Music sits at
story.json music.db (RMS dBFS, default -21) and ducks about 8 dB under the voice. In the head-fake pause (before a
"fake-snap" line) the music drops away and slams back in on the snap. Master: smooth limiter, peak -1 dBFS, about -14.5 LUFS.
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sound import SR, secs, db, rng, rms_db, place, write_wav, music, follow, LIB  # noqa: E402

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = json.load(open(os.path.join(HERE, "story.json"), encoding="utf-8"))
T = json.load(open(os.path.join(HERE, "build/timings.json"))); L = T["lines"]; TOTAL = T["total"]
CUT = [0] + [l["start"] - 0.1 for l in L[1:]] + [TOTAL]; ID = {l["id"]: i for i, l in enumerate(L)}
def at(scene, w, nth=0):
    """when a word is spoken in a scene; "start" / "end" are the cut into the scene and its last word"""
    i = ID[scene]
    if w in ("start", "end"): return CUT[i] if w == "start" else L[i]["end"]
    hits = [x["t"] for x in L[i]["words"] if re.sub(r"[^a-z']", "", x["w"].lower()).startswith(w.replace("shit", "sht"))]
    if len(hits) <= nth: sys.exit(f"no word {w!r} in scene {scene}")
    return hits[nth]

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

    cues = [(at("car", l["word"]) - 0.02, LIB["pop"](pitch=1 + 0.15 * i), -9) for i, l in enumerate(S["title"])]
    cues += [(c - 0.3, LIB["whoosh"](seed=int(c * 10)), -19) for c in CUT[1:-1]]
    cues += [(at(l["id"], w) - 0.14, LIB["swish"](seed=i), -25) for i, l in enumerate(L) for w in l["cuts"]]     # softer swipe on cuts inside a scene
    for s in S.get("stamps", []):
        t = at(s[0], s[3], s[6] if len(s) > 6 else 0) + (s[7] if len(s) > 7 else 0); cues += [(t, LIB["hit"](), -14), (t, LIB["pop"](pitch=0.8), -12)]
    r = rng(3)
    for k, c in enumerate(S.get("sfx", [])):         # [name, scene, word, plus, gain dB, {count, step | spread, pitch, jitter, dur, nth}]
        name, scene, w, plus, gain = c[:5]; o = c[5] if len(c) > 5 else {}; count = o.get("count", 1)
        for j in range(count):
            kw = {"pitch": o.get("pitch", 1) + o.get("jitter", 0) * r.random(), "seed": 100 * k + j, **({"dur": o["dur"]} if "dur" in o else {})}
            t = at(scene, w, o.get("nth", 0)) + plus + (j * o["step"] if "step" in o else r.random() * o.get("spread", 0) if count > 1 else 0)
            cues.append((t, LIB[name](**kw), gain))
    fx = np.zeros_like(out)
    for t, x, g in cues: place(fx, x, secs(t), db(g))
    out += fx * (1 - 0.42 * follow(vo, 0.01, 0.12))[:, None]        # effects dip about 5 dB while the narrator talks, full in the gaps

    out += np.stack([vo, vo], 1) * db(-1.5)
    out *= db(5.4); pk = maximum_filter1d(np.abs(out).max(1), secs(0.008))          # louder, then a smooth limiter at -1 dBFS
    g = uniform_filter1d(np.minimum(1, db(-1.2) / np.maximum(pk, 1e-6)), secs(0.006)); out = np.clip(out * g[:, None], -db(-1), db(-1)).astype(np.float32)
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True); write_wav(os.path.join(HERE, "build/mix.wav"), out)
    if "--sound-only" in sys.argv: return print("wrote build/mix.wav")
    dst = os.path.join(HERE, "out", f'{S.get("slug", "blocky-short")}.mp4')
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(HERE, "build/frames.mp4"), "-i", os.path.join(HERE, "build/mix.wav"),
                           "-c:v", "libx264", "-preset", "faster", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", dst])
    print(f"wrote {os.path.relpath(dst, HERE)}")

if __name__ == "__main__":
    main()
