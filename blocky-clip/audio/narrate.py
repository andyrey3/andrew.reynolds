"""Narrate the clip with the offline house voice (Kokoro am_adam via the aiTrends 2D studio kit)
and write per-word timings for captions and cuts.

  python3 audio/narrate.py            -> build/vo.wav + build/timings.json
"""
import json, os, sys, glob
import numpy as np, soundfile as sf

KIT = glob.glob(os.path.expanduser("~/.claude/plugins/synced/*/aitrends-2d-studio/skills/make-2d-video/kit"))[0]
sys.path.insert(0, os.path.join(KIT, "tools"))
import voice  # noqa: E402

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# say = what the voice reads, show = what the caption shows (same word count)
LINES = [
    {"say": "Can one farmer stop a hundred angry chickens?", "show": "CAN 1 FARMER STOP A HUNDRED ANGRY CHICKENS?"},
    {"say": "They want revenge for every egg he ever took.", "show": "THEY WANT REVENGE FOR EVERY EGG HE EVER TOOK."},
    {"say": "So he grabs his secret weapon.", "show": "SO HE GRABS HIS SECRET WEAPON."},
    {"say": "One bucket of corn.", "show": "ONE BUCKET OF CORN."},
    {"say": "Geegee. Easy.", "show": "GG. EZ."},
]
EXTRA = {"chickens": "ʧ ˈ ɪ k ə n z", "geegee": "ʤ ˈ i ʤ ˈ i"}  # words missing from the voice's dictionary

def load_tts():
    import sherpa_onnx as so
    D = voice.models.ensure("kokoro-multi-lang-v1_0"); lex = os.path.join(HERE, "build/lexicon-us-en.txt")
    with open(lex, "w") as f:
        f.write(open(f"{D}/lexicon-us-en.txt").read() + "".join(f"{k} {v}\n" for k, v in EXTRA.items()))
    return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(
        model=f"{D}/model.onnx", voices=f"{D}/voices.bin", tokens=f"{D}/tokens.txt", data_dir=f"{D}/espeak-ng-data",
        dict_dir=f"{D}/dict", lexicon=lex), num_threads=4), max_num_sentences=1))

START, GAP, SPEED, TOTAL = 0.15, 0.22, 1.08, 10.0

def main():
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    tts = load_tts(); sr = tts.sample_rate; sid = voice.VOICES.index("am_adam")
    out, t, lines = [np.zeros(int(START * sr), np.float32)], START, []
    for ln in LINES:
        a = np.array(tts.generate(ln["say"], sid=sid, speed=SPEED).samples, np.float32)
        nz = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]
        a = a[max(0, nz[0] - int(0.02 * sr)): nz[-1] + int(0.05 * sr)]
        d = len(a) / sr
        words = ln["show"].split(); say = ln["say"].split()
        w = np.array([len(x) + 2 for x in say], float); edges = np.concatenate([[0], np.cumsum(w) / w.sum()]) * d
        lines.append({"start": round(t, 3), "end": round(t + d, 3),
                      "words": [{"w": words[i] if len(words) == len(say) else words[min(i, len(words) - 1)],
                                 "t": round(t + edges[i], 3)} for i in range(len(say))]})
        out += [a, np.zeros(int(GAP * sr), np.float32)]; t += d + GAP
    y = np.concatenate(out)
    y = np.pad(y, (0, max(0, int(TOTAL * sr) - len(y))))[: int(TOTAL * sr)]
    sf.write(os.path.join(HERE, "build/vo.wav"), y / np.abs(y).max() * 0.89, sr)
    json.dump({"total": TOTAL, "lines": lines}, open(os.path.join(HERE, "build/timings.json"), "w"), indent=1)
    print(f"narration ends at {t - GAP:.2f}s (clip {TOTAL}s)"); [print(l["start"], l["end"], " ".join(x["w"] for x in l["words"])) for l in lines]

if __name__ == "__main__":
    main()
