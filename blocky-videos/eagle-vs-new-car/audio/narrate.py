"""Narrate story.json offline (Kokoro-82M, Apache-2.0, via sherpa-onnx) and write per-word timings.

  python3 audio/narrate.py     -> build/vo.wav + build/timings.json
First run downloads the voice model (~330 MB, from the sherpa-onnx GitHub releases) to ~/.cache/blocky-shorts
(override with BLOCKY_MODELS). Words missing from the voice dictionary would be skipped silently, so they are
checked first: plurals are added automatically, anything else stops the run with a list to put in story.json "lexicon".

Delivery: each line's "beat" sets how it is read. There is a 0.8 s break between the stakes and the big question.
The head fake is read energized and excited: "fake-setup" gets the "excited" delivery, then a dramatic pause (0.8 s),
then "fake-snap" gets the bigger "hype" delivery. Other lines are "gap" s apart (default 0.22) and the
sentences inside a line "sentenceGap" s apart. "show" maps spoken words to caption words. A line can override with "delivery"
(normal | excited | hype, or a dict of the DELIVERY fields) and "pause" (silence before it, seconds).
Excited/hype raise the pitch and widen its swing with Praat's PSOLA (praat-parselmouth), read a bit faster, and push
the level and brightness, so it sounds like the same narrator getting hyped.
"""
import hashlib, json, math, os, re, subprocess, sys, tarfile, urllib.request
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.environ.get("BLOCKY_MODELS", os.path.expanduser("~/.cache/blocky-shorts"))
MODEL = "kokoro-multi-lang-v1_0"
URL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{MODEL}.tar.bz2"
# Kokoro v1.0 English speaker ids 0-27, in order. Male narrators: am_adam (default), am_michael, am_eric, bm_george...
VOICES = ("af_alloy,af_aoede,af_bella,af_heart,af_jessica,af_kore,af_nicole,af_nova,af_river,af_sarah,af_sky,am_adam,am_echo,am_eric,"
          "am_fenrir,am_liam,am_michael,am_onyx,am_puck,am_santa,bf_alice,bf_emma,bf_isabella,bf_lily,bm_daniel,bm_fable,bm_george,bm_lewis").split(",")
START, GAP = 0.15, 0.22
TAIL, MAX = 1.2, 179.0  # the video ends TAIL s after the last word; Shorts must stay under 3 minutes
# speed: x voice speed | semis: pitch up (semitones) | swing: x pitch range | push: louder (dB) | bright: treble lift
DELIVERY = {"normal":  dict(speed=1.0, semis=0, swing=1.0, push=0, bright=0),
            "excited": dict(speed=1.1, semis=2, swing=1.5, push=2.5, bright=0.3),
            "hype":    dict(speed=1.14, semis=3, swing=1.8, push=4, bright=0.45)}
BEATS = {"fake-setup": {"delivery": "excited"}, "fake-snap": {"delivery": "hype", "pause": 0.8}}
BREAKS = {frozenset(("stakes", "question")): 0.8}  # the pause between these two beats, in either order

def delivery(ln, prev=None):
    brk = BREAKS.get(frozenset(((prev or {}).get("beat"), ln.get("beat"))))
    d = {**({"pause": brk} if brk else {}), **BEATS.get(ln.get("beat"), {}), **{k: ln[k] for k in ("delivery", "pause") if k in ln}}
    v = d.get("delivery", "normal")
    return {**DELIVERY["normal"], **(DELIVERY[v] if isinstance(v, str) else v)}, d.get("pause"), v if isinstance(v, str) else "custom"

def energize(a, sr, dv):
    """Same voice, more excited: higher and livelier pitch (PSOLA) and brighter. Duration is kept. Level is set in main()."""
    import numpy as np
    from scipy import signal
    if dv["semis"] or dv["swing"] != 1:
        try:
            import parselmouth
            from parselmouth.praat import call
            snd = parselmouth.Sound(a.astype(np.float64), sr)
            med = call(snd.to_pitch(pitch_floor=70, pitch_ceiling=500), "Get quantile", 0, 0, 0.5, "Hertz")
            if med == med:  # not NaN
                a = call(snd, "Change gender", 70, 500, 1.0, med * 2 ** (dv["semis"] / 12), dv["swing"], 1.0).values[0].astype(np.float32)
        except ImportError:
            print("praat-parselmouth is missing, so excited lines only get faster and louder (pip install praat-parselmouth)")
    if dv["bright"]:
        a = a + dv["bright"] * signal.sosfilt(signal.butter(2, 2500, "highpass", fs=sr, output="sos"), a).astype(np.float32)
    return a

def ensure():
    try:
        import sherpa_onnx, soundfile, numpy, scipy, parselmouth  # noqa: F401
    except ImportError:
        cmd = [sys.executable, "-m", "pip", "install", "-q", "sherpa-onnx", "soundfile", "numpy", "scipy", "praat-parselmouth"]
        if subprocess.call(cmd): subprocess.check_call(cmd + ["--break-system-packages"])
    d = os.path.join(CACHE, MODEL)
    if not os.path.isdir(d):
        os.makedirs(CACHE, exist_ok=True); tmp = d + ".tar.bz2"
        print(f"downloading the voice model once (~330 MB) to {CACHE} ...", flush=True)
        urllib.request.urlretrieve(URL, tmp)
        with tarfile.open(tmp) as t: t.extractall(CACHE)
        os.remove(tmp)
    return d

def speak(job):
    """worker: say a list of (file, (sentence, speed)) and save each as WAV"""
    import sherpa_onnx as so, soundfile as sf
    (D, lexfile, bank), sid, items = job
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(
        model=f"{D}/model.onnx", voices=bank, tokens=f"{D}/tokens.txt", data_dir=f"{D}/espeak-ng-data",
        dict_dir=f"{D}/dict", lexicon=lexfile), num_threads=1), max_num_sentences=1))
    for path, (text, v) in items:
        a = tts.generate(text, sid=sid, speed=v); sf.write(path, a.samples, a.sample_rate, subtype="FLOAT")

def main():
    story = json.load(open(os.path.join(HERE, "story.json"), encoding="utf-8"))
    voice, speed = story.get("voice", {}).get("name", "am_adam"), story.get("voice", {}).get("speed", 1.08)
    total = story.get("total", "auto")  # "auto": the length follows the script. Never cut words to hit a length.
    gap, sgap, swap = story.get("gap", GAP), story.get("sentenceGap", 0.1), story.get("show", {})
    D = ensure()
    import numpy as np, soundfile as sf, sherpa_onnx as so
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)

    base = f"{D}/lexicon-gb-en.txt" if voice.startswith("b") else f"{D}/lexicon-us-en.txt"
    lex = {}
    for ln in open(base, encoding="utf-8"):
        w, _, ph = ln.rstrip("\n").partition(" "); lex.setdefault(w, ph)
    extra = {k.lower(): v for k, v in story.get("lexicon", {}).items()}
    missing = []
    for w in sorted({w for l in story["lines"] for w in re.findall(r"[a-z']+", l["say"].lower())}):
        if w in lex or w in extra: continue
        if w.endswith("s") and w[:-1] in lex: extra[w] = lex[w[:-1]] + " z"; print(f"added plural: {w}")
        else: missing.append(w)
    if missing:
        sys.exit(f"Not in the voice dictionary: {', '.join(missing)}. Spell them differently in \"say\" or add phonemes "
                 f"to story.json \"lexicon\" (copy them from a similar word: grep '^word ' {base}). Write numbers as words.")
    lexfile = os.path.join(HERE, "build", "lexicon.txt")
    with open(lexfile, "w", encoding="utf-8") as f:
        f.write(open(base, encoding="utf-8").read() + "".join(f"{k} {v}\n" for k, v in extra.items()))

    sid, blend, bank = VOICES.index(voice), story.get("voice", {}).get("blend"), f"{D}/voices.bin"
    if blend:                                          # mix stock voices: {"am_fenrir": 0.7, "am_liam": 0.3}
        V = np.fromfile(bank, np.float32).reshape(-1, 510, 256); bank = os.path.join(HERE, "build", "voices.bin")
        V[sid] = sum(w * V[VOICES.index(v)].copy() for v, w in blend.items()); V.tofile(bank)
    voices = (D, lexfile, bank)
    jobs = {}                                          # every sentence, spoken once and cached in build/voice
    os.makedirs(os.path.join(HERE, "build/voice"), exist_ok=True)
    key = lambda text, v: os.path.join(HERE, "build/voice", hashlib.sha1(json.dumps([text, voice, blend, round(v, 4), extra]).encode()).hexdigest()[:16] + ".wav")
    split = lambda ln: re.split(r"(?<=[.!?])\s+", ln["say"].strip())
    for i, ln in enumerate(story["lines"]):
        v = speed * delivery(ln, story["lines"][i - 1] if i else None)[0]["speed"]
        for sent in split(ln):
            if not os.path.exists(key(sent, v)): jobs[key(sent, v)] = (sent, v)
    if jobs:
        todo = sorted(jobs.items(), key=lambda j: -len(j[1][0])); n = min(4, os.cpu_count() or 1, len(todo))
        with ProcessPoolExecutor(n) as ex: list(ex.map(speak, [(voices, sid, todo[k::n]) for k in range(n)]))
    sr = 24000
    clips = []
    for i, ln in enumerate(story["lines"]):
        dv, pause, how = delivery(ln, story["lines"][i - 1] if i else None)
        a, edges, pos = [], [], 0.0
        for k, sent in enumerate(split(ln)):   # one sentence at a time: tighter word timings
            x, sr = sf.read(key(sent, speed * dv["speed"]), dtype="float32")
            nz = np.where(np.abs(x) > 0.01 * np.abs(x).max())[0]
            x = energize(x[max(0, nz[0] - int(0.02 * sr)): nz[-1] + int(0.05 * sr)], sr, dv)
            if k: a.append(np.zeros(int(sgap * sr), np.float32)); pos += len(a[-1]) / sr
            ws = sent.split(); w = np.array([len(y) + 2 + 3 * (y[-1] in ",") for y in ws], float); d = len(x) / sr
            edges += [(ws[j], pos + e * d) for j, e in enumerate(np.concatenate([[0], np.cumsum(w)[:-1]]) / w.sum())]
            a.append(x); pos += d
        clips.append((np.concatenate(a), dv, gap if pause is None else pause, how, edges))
    rms = lambda a: 20 * np.log10(np.sqrt(np.mean(a * a)) + 1e-9)
    plain = [a for a, dv, *_ in clips if not dv["push"]] or [a for a, *_ in clips]
    ref, peak = np.median([rms(a) for a in plain]), max(np.abs(a).max() for a in plain)
    out, t, lines = [], 0.0, []
    for i, (ln, (a, dv, pause, how, edges)) in enumerate(zip(story["lines"], clips)):
        if dv["push"]:  # louder than the normal lines by "push" dB, peaks soft-limited to theirs
            a = np.tanh(a * 10 ** ((ref + dv["push"] - rms(a)) / 20) / peak) * peak
        pause = START if i == 0 else pause; out.append(np.zeros(int(pause * sr), np.float32)); t += pause
        d = len(a) / sr
        lines.append({"id": ln.get("id"), "cuts": ln.get("cuts", []), "start": round(t, 3), "end": round(t + d, 3), "beat": ln.get("beat"), "delivery": how,
                      "words": [{"w": re.sub(r"[A-Z']+", lambda m: swap.get(m[0], m[0]), w.upper()), "t": round(t + e, 3)} for w, e in edges]})
        out.append(a); t += d
    end = t
    if total == "auto": total = round(min(MAX, math.ceil((end + TAIL) * 30) / 30), 3)
    y = np.concatenate(out); y = np.pad(y, (0, max(0, int(total * sr) - len(y))))[: int(total * sr)]
    sf.write(os.path.join(HERE, "build/vo.wav"), y / np.abs(y).max() * 0.89, sr)
    json.dump({"total": total, "lines": lines}, open(os.path.join(HERE, "build/timings.json"), "w"), indent=1)
    for l in lines: print(f'{l["start"]:5.2f}-{l["end"]:5.2f}  {l["delivery"]:8s} {" ".join(x["w"] for x in l["words"])}')
    n = sum(len(l["words"]) for l in lines); print(f"{n} words, {n / end:.2f} words/s, {n / end * 60:.0f} wpm")
    print(f"narration ends at {end:.2f}s, video is {total:.2f}s" + ("  <-- OVER 3 MINUTES: Shorts must stay under 3:00" if end + TAIL > MAX else
          "  <-- the narration runs past the fixed \"total\": raise it or use \"auto\"" if end > total - 0.4 else ""))

if __name__ == "__main__":
    main()
