"""Voice an episode offline (Kokoro-82M, Apache-2.0, via sherpa-onnx) and write word timings and mouth movement.

  python3 audio/narrate.py [episode]     -> episodes/<episode>/build/vo.wav + timings.json   (default: 01-kitchen-floor)

story.json: "voices" gives each speaker a voice (a name, or a mix like {"am_michael": 0.7, "am_onyx": 0.3}), a speed and an
optional "pitch" (1.07 = a little higher, same pace), or "recorded": true to use your own recording (see import_voice.py); each line has who, say, shot, and optional "pause" (silence before
it, default "gap"). Every sentence is cached, so only changed lines are spoken again. Words the voice does not know would be
skipped silently, so they stop the run with a list for "lexicon".
"""
import hashlib, json, math, os, re, sys
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = os.path.join(ROOT, "episodes", next((a for a in sys.argv[1:] if not a.startswith("-")), "01-kitchen-floor"))
D = os.path.join(os.environ.get("BLOCKY_MODELS", os.path.expanduser("~/.cache/blocky-shorts")), "kokoro-multi-lang-v1_0")
URL = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2"
VOICES = ("af_alloy,af_aoede,af_bella,af_heart,af_jessica,af_kore,af_nicole,af_nova,af_river,af_sarah,af_sky,am_adam,am_echo,am_eric,"
          "am_fenrir,am_liam,am_michael,am_onyx,am_puck,am_santa,bf_alice,bf_emma,bf_isabella,bf_lily,bm_daniel,bm_fable,bm_george,bm_lewis").split(",")

def speak(job):
    import numpy as np, sherpa_onnx as so, soundfile as sf
    from scipy.signal import resample
    lexfile, bank, slots, items = job
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(
        model=f"{D}/model.onnx", voices=bank, tokens=f"{D}/tokens.txt", data_dir=f"{D}/espeak-ng-data",
        dict_dir=f"{D}/dict", lexicon=lexfile), num_threads=1), max_num_sentences=1))
    for path, text, voice, v, pitch in items:
        a = tts.generate(text, sid=slots[voice], speed=v / pitch); x = np.array(a.samples, np.float32)
        sf.write(path, x if pitch == 1 else resample(x, int(len(x) / pitch)), a.sample_rate, subtype="FLOAT")

def main():
    import numpy as np, soundfile as sf
    if not os.path.isdir(D): sys.exit(f"Voice model missing: unpack {URL} into {os.path.dirname(D)}")
    S = json.load(open(f"{EP}/story.json", encoding="utf-8")); os.makedirs(f"{EP}/build/voice", exist_ok=True)
    base = open(f"{D}/lexicon-us-en.txt", encoding="utf-8").read(); lex = {}
    for ln in base.splitlines(): w, _, ph = ln.partition(" "); lex.setdefault(w, ph)
    extra, missing = {k.lower(): v for k, v in S.get("lexicon", {}).items()}, []
    for w in sorted({w for l in S["lines"] for w in re.findall(r"[a-z']+", l["say"].lower())}):
        if w in lex or w in extra: continue
        if w.endswith("'s") and w[:-2] in lex: extra[w] = lex[w[:-2]] + (" s" if lex[w[:-2]][-1] in "ptkfθ" else " z")
        elif w.endswith("s") and w[:-1] in lex: extra[w] = lex[w[:-1]] + " z"
        else: missing.append(w)
    if missing: sys.exit(f"Not in the voice dictionary: {', '.join(missing)}. Respell them or add phonemes to story.json \"lexicon\".")
    lexfile = f"{EP}/build/lexicon.txt"; open(lexfile, "w", encoding="utf-8").write(base + "".join(f"{k} {v}\n" for k, v in extra.items()))
    split = lambda s: re.split(r"(?<=[.!?])\s+", s.strip())
    def key(l, s):
        v = S["voices"][l["who"]]; sp = v["speed"] * l.get("speed", 1)
        return f"{EP}/build/voice/" + hashlib.sha1(json.dumps([s, v["voice"], round(sp, 4), extra] + ([v["pitch"]] if "pitch" in v else [])).encode()).hexdigest()[:16] + ".wav", s, json.dumps(v["voice"]), sp, v.get("pitch", 1)
    own = lambda l: f"{EP}/voice/{l['who']}/{l['id']}.wav" if S["voices"][l["who"]].get("recorded") else None
    lost = [l["id"] for l in S["lines"] if own(l) and not os.path.exists(own(l))]
    if lost: sys.exit(f"No recording for: {', '.join(lost)}. Run audio/import_voice.py first.")
    def takes(l):
        """[(sentence, sound)]: one file per sentence, or a recorded line cut at its longest pauses"""
        S_ = split(l["say"])
        if not own(l): return [(s, sf.read(key(l, s)[0], dtype="float32")[0]) for s in S_]
        x, _ = sf.read(own(l), dtype="float32"); h = 240; e = np.sqrt(np.mean(x[: len(x) // h * h].reshape(-1, h) ** 2, 1)); q = e < np.percentile(e, 95) * 0.06; runs, st = [], None
        for i, v in enumerate(list(q) + [False]):
            if v and st is None: st = i
            if not v and st is not None: runs += [(i - st, (st + i) // 2)] if st > 3 and i < len(q) - 3 else []; st = None
        runs = sorted(r[1] for r in sorted(r for r in runs if r[0] >= 8)[::-1][: len(S_) - 1])
        if len(runs) < len(S_) - 1: return [(l["say"], x)]
        c = [0] + [r * h for r in runs] + [len(x)]; return [(s, x[a:b]) for s, a, b in zip(S_, c, c[1:])]
    jobs = {k[0]: k for l in S["lines"] if not own(l) for s in split(l["say"]) if not os.path.exists((k := key(l, s))[0])}
    if jobs:
        raw = np.fromfile(f"{D}/voices.bin", np.float32).reshape(-1, 510, 256); bank = raw.copy(); slots = {}      # every speaker gets a slot; mixes are weighted sums
        for n_, v in enumerate(S["voices"].values()): m = v["voice"] if isinstance(v["voice"], dict) else {v["voice"]: 1}; bank[n_] = sum(w * raw[VOICES.index(k)] for k, w in m.items()); slots[json.dumps(v["voice"])] = n_
        bank.tofile(f"{EP}/build/voices.bin"); todo = sorted(jobs.values(), key=lambda j: -len(j[1])); n = min(4, os.cpu_count() or 1, len(todo))
        with ProcessPoolExecutor(n) as ex: list(ex.map(speak, [(lexfile, f"{EP}/build/voices.bin", slots, todo[k::n]) for k in range(n)]))
    sr, out, t, lines = 24000, [], 0.0, []
    lv = {}
    for l in S["lines"]:                                   # same loudness for every speaker
        for _, x in takes(l): lv.setdefault(l["who"], []).append(x[np.abs(x) > 0.02])
    gain = {w: 0.09 / np.sqrt(np.mean(np.concatenate(v) ** 2)) for w, v in lv.items()}
    for l in S["lines"]:
        pause = l.get("pause", S.get("gap", 0.4)); out.append(np.zeros(int(pause * sr), np.float32)); t += pause
        start, words = t, []
        for k, (s, x) in enumerate(takes(l)):
            nz = np.where(np.abs(x) > 0.01 * np.abs(x).max())[0]; x = x[max(0, nz[0] - 480): nz[-1] + 1200] * gain[l["who"]]
            if k: g = l.get("sentenceGap", S.get("sentenceGap", 0.28)); out.append(np.zeros(int(g * sr), np.float32)); t += g
            ws = s.split(); w = np.array([len(y) + 2 + 3 * (y[-1] in ",") for y in ws], float); e = np.concatenate([[0], np.cumsum(w)[:-1]]) / w.sum() * len(x) / sr
            words += [{"w": a, "t": round(float(t + b), 3)} for a, b in zip(ws, e)]; out.append(x); t += len(x) / sr
        lines.append({**{k: v for k, v in l.items() if k != "say"}, "start": round(start, 3), "end": round(t, 3), "words": words})
    total = math.ceil((t + S.get("tail", 3)) * 30) / 30
    y = np.concatenate(out); y = np.pad(y, (0, int(total * sr) - len(y))); y *= min(1, 0.95 / np.abs(y).max()); sf.write(f"{EP}/build/vo.wav", y, sr)
    fr = sr // 30; e = np.sqrt(np.mean(y[: len(y) // fr * fr].reshape(-1, fr) ** 2, 1)); e = np.clip(e / (np.percentile(e[e > 0.01], 85) + 1e-9), 0, 1) ** 0.8
    json.dump({"total": total, "voiceEnd": round(t, 3), "lines": lines, "mouth": [round(float(v), 2) for v in e]}, open(f"{EP}/build/timings.json", "w"))
    for l in lines: print(f'{l["start"]:6.2f}-{l["end"]:6.2f} {l["who"]:6s} {" ".join(w["w"] for w in l["words"])}')
    n = sum(len(l["words"]) for l in lines); print(f"{n} words, {n / t * 60:.0f} wpm, voice ends {t:.1f}s, video {total:.1f}s")

if __name__ == "__main__": main()
