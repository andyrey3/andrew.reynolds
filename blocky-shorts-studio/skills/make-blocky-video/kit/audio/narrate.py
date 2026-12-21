"""Narrate story.json offline (Kokoro-82M, Apache-2.0, via sherpa-onnx) and write per-word timings.

  python3 audio/narrate.py     -> build/vo.wav + build/timings.json
First run downloads the voice model (~330 MB, from the sherpa-onnx GitHub releases) to ~/.cache/blocky-shorts
(override with BLOCKY_MODELS). Words missing from the voice dictionary would be skipped silently, so they are
checked first: plurals are added automatically, anything else stops the run with a list to put in story.json "lexicon".
"""
import json, os, re, subprocess, sys, tarfile, urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.environ.get("BLOCKY_MODELS", os.path.expanduser("~/.cache/blocky-shorts"))
MODEL = "kokoro-multi-lang-v1_0"
URL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{MODEL}.tar.bz2"
# Kokoro v1.0 English speaker ids 0-27, in order. Male narrators: am_adam (default), am_michael, am_eric, bm_george...
VOICES = ("af_alloy,af_aoede,af_bella,af_heart,af_jessica,af_kore,af_nicole,af_nova,af_river,af_sarah,af_sky,am_adam,am_echo,am_eric,"
          "am_fenrir,am_liam,am_michael,am_onyx,am_puck,am_santa,bf_alice,bf_emma,bf_isabella,bf_lily,bm_daniel,bm_fable,bm_george,bm_lewis").split(",")
START, GAP = 0.15, 0.22

def ensure():
    try:
        import sherpa_onnx, soundfile, numpy  # noqa: F401
    except ImportError:
        cmd = [sys.executable, "-m", "pip", "install", "-q", "sherpa-onnx", "soundfile", "numpy", "scipy"]
        if subprocess.call(cmd): subprocess.check_call(cmd + ["--break-system-packages"])
    d = os.path.join(CACHE, MODEL)
    if not os.path.isdir(d):
        os.makedirs(CACHE, exist_ok=True); tmp = d + ".tar.bz2"
        print(f"downloading the voice model once (~330 MB) to {CACHE} ...", flush=True)
        urllib.request.urlretrieve(URL, tmp)
        with tarfile.open(tmp) as t: t.extractall(CACHE)
        os.remove(tmp)
    return d

def main():
    story = json.load(open(os.path.join(HERE, "story.json"), encoding="utf-8"))
    voice, speed = story.get("voice", {}).get("name", "am_adam"), story.get("voice", {}).get("speed", 1.08)
    total = story.get("total", 10)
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

    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(
        model=f"{D}/model.onnx", voices=f"{D}/voices.bin", tokens=f"{D}/tokens.txt", data_dir=f"{D}/espeak-ng-data",
        dict_dir=f"{D}/dict", lexicon=lexfile), num_threads=4), max_num_sentences=1))
    sr, sid = tts.sample_rate, VOICES.index(voice)
    out, t, lines = [np.zeros(int(START * sr), np.float32)], START, []
    for ln in story["lines"]:
        a = np.array(tts.generate(ln["say"], sid=sid, speed=speed).samples, np.float32)
        nz = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]
        a = a[max(0, nz[0] - int(0.02 * sr)): nz[-1] + int(0.05 * sr)]; d = len(a) / sr
        say, show = ln["say"].split(), ln["show"].split()
        if len(say) != len(show): sys.exit(f'"say" and "show" need the same number of words: {ln}')
        w = np.array([len(x) + 2 for x in say], float); edges = np.concatenate([[0], np.cumsum(w) / w.sum()]) * d
        lines.append({"start": round(t, 3), "end": round(t + d, 3), "words": [{"w": show[i], "t": round(t + edges[i], 3)} for i in range(len(say))]})
        out += [a, np.zeros(int(GAP * sr), np.float32)]; t += d + GAP
    end = t - GAP
    y = np.concatenate(out); y = np.pad(y, (0, max(0, int(total * sr) - len(y))))[: int(total * sr)]
    sf.write(os.path.join(HERE, "build/vo.wav"), y / np.abs(y).max() * 0.89, sr)
    json.dump({"total": total, "lines": lines}, open(os.path.join(HERE, "build/timings.json"), "w"), indent=1)
    for l in lines: print(f'{l["start"]:5.2f}-{l["end"]:5.2f}  {" ".join(x["w"] for x in l["words"])}')
    print(f"narration ends at {end:.2f}s of {total}s" + ("  <-- TOO LONG: shorten the lines or raise voice speed" if end > total - 0.4 else ""))

if __name__ == "__main__":
    main()
