"""Build the soundtrack from story.json and mux it with the frames.

  python3 audio/mix.py [episode]     -> episodes/<episode>/build/mix.wav and out/<slug>.mp4   (--sound-only: just the mix)
story.json: "music": {"db", "lift": [line, word]}  "sfx": [name, line, word, plus, gain dB, {pitch, dur, count, step, nth}]
--clip 10 makes a short test from the first 10 seconds (needs frames_clip.mp4: node render.mjs --frames 0-300, see clip.sh).
"places": [[shot or "*", ambience, gain dB], ...] plays an ambience while that shot is on screen. Music and effects sit under the voices.
Master: peak -1 dBFS, about -14.5 LUFS.
"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sound as snd  # noqa: E402
from sound import SR, secs, db, rms_db, place, follow, LIB  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EP = os.path.join(ROOT, "episodes", next((a for a in sys.argv[1:] if not a.startswith("-") and not a.isdigit()), "01-kitchen-floor")); CLIP = int(sys.argv[sys.argv.index("--clip") + 1]) if "--clip" in sys.argv else 0
S = json.load(open(f"{EP}/story.json", encoding="utf-8")); T = json.load(open(f"{EP}/build/timings.json")); L = T["lines"]; TOTAL = T["total"]; ID = {l["id"]: l for l in L}
END = T["voiceEnd"] + 0.35
def at(line, w, nth=0):
    if line == "end": return END
    l = ID[line]
    if w in ("start", "end"): return l[w]
    if w == "cut": return l["start"] - l.get("lead", 0.12)
    hits = [x["t"] for x in l["words"] if re.sub(r"[^a-z0-9']", "", x["w"].lower()).startswith(w)]
    if len(hits) <= nth: sys.exit(f"no word {w!r} in line {line}")
    return hits[nth]

def main():
    n = secs(TOTAL); out = np.zeros((n, 2), np.float32); vo, vsr = sf.read(f"{EP}/build/vo.wav", dtype="float32")
    vo = resample_poly(vo, SR // 100, vsr // 100).astype(np.float32)[:n]; vo = np.pad(vo, (0, n - len(vo))); duck = follow(vo)
    cuts = []                                              # the same camera cuts as show.js
    for l in L:
        cuts.append((0 if l is L[0] else l["start"] - l.get("lead", 0.12), l["shot"])); cuts += [(at(l["id"], *c[::2]) - 0.06, c[1]) for c in l.get("cuts", [])]
    cuts.append((END, "end")); cuts.append((TOTAL, None))
    M = S.get("music", {}); lift = at(*M["lift"]) if "lift" in M else TOTAL * 0.75
    m = snd.music(TOTAL + 0.5, lift, **{k: v for k, v in M.items() if k not in ("db", "lift")})[:n]; m *= db(M.get("db", -24) - rms_db(m)); m[: secs(0.3)] *= np.linspace(0, 1, secs(0.3))[:, None]; m[-secs(1.6):] *= np.linspace(1, 0, secs(1.6))[:, None] ** 1.5
    out += m * (1 - 0.35 * duck)[:, None]
    used = {p[0] for p in S.get("places", [])}
    for shot, name, gain in S.get("places", []):           # ambience follows the picture, with short crossfades
        g = np.zeros(n, np.float32)
        for (a, s), (b, _) in zip(cuts, cuts[1:]):
            if s == shot or (shot == "*" and s not in used): g[secs(a):secs(b)] = 1
        if g.any(): a = getattr(snd, name)(TOTAL)[:n]; out += a * (db(gain - rms_db(a)) * uniform_filter1d(g, secs(0.12)))[:, None]
    fx = np.zeros_like(out)
    for k, c in enumerate(S.get("sfx", [])):
        name, line, w, plus, gain = c[:5]; o = c[5] if len(c) > 5 else {}
        for j in range(o.get("count", 1)):
            x = LIB[name](seed=100 * k + j, **{q: o[q] for q in ("pitch", "dur") if q in o}); place(fx, x, secs(at(line, w, o.get("nth", 0)) + plus + j * o.get("step", 0)), db(gain))
    out += fx * (1 - 0.35 * follow(vo, 0.01, 0.12))[:, None]
    wet = snd.reverb(np.stack([vo, vo], 1), 0.5, 0.1, 9); out += wet * db(-1.5)                   # a touch of kitchen on the voices
    out *= db(M.get("master", 6.2)); pk = maximum_filter1d(np.abs(out).max(1), secs(0.008)); g = uniform_filter1d(np.minimum(1, db(-1.2) / np.maximum(pk, 1e-6)), secs(0.006)); out = np.clip(out * g[:, None], -db(-1), db(-1))
    wav, pic, tag = ("mix_clip.wav", "frames_clip.mp4", f"-{CLIP}s") if CLIP else ("mix.wav", "frames.mp4", "")
    if CLIP: out = out[: secs(CLIP)]; out[-secs(0.35):] *= np.linspace(1, 0, secs(0.35))[:, None]
    sf.write(f"{EP}/build/{wav}", out, SR, subtype="PCM_16")
    if "--sound-only" in sys.argv: return print("wrote build/" + wav)
    os.makedirs(f"{ROOT}/out", exist_ok=True); dst = f"{ROOT}/out/{os.path.basename(EP)[:2]}-{S['slug']}{tag}.mp4"
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", f"{EP}/build/{pic}", "-i", f"{EP}/build/{wav}", "-c:v", "libx264", "-preset", "faster", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", dst])
    print(f"wrote {os.path.relpath(dst, ROOT)}")

if __name__ == "__main__": main()
