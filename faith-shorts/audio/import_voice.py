"""Use a narrator you recorded elsewhere (for example Google AI Studio) for one speaker.

  python3 audio/import_voice.py 01-kitchen-floor JESUS recording.wav      (any sound file)
  python3 audio/import_voice.py 01-kitchen-floor JESUS --script           prints the lines to paste and record in one take

Finds each of the speaker's lines in the take, speeds it up with the pitch kept (voices.<who>.tempo in story.json, default 1.12),
evens out the volume and saves episodes/<ep>/voice/<who>/<line>.wav. narrate.py then uses these instead of the built-in voice.
"""
import difflib, json, os, re, subprocess, sys
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 24000
W = os.path.join(os.environ.get("BLOCKY_MODELS", os.path.expanduser("~/.cache/blocky-shorts")), "sherpa-onnx-whisper-tiny.en")
NUM = {"1st": "first", "1": "one", "3": "three", "19": "nineteen", "2": "two"}
words = lambda s: [NUM.get(w, w) for w in re.findall(r"[a-z0-9]+", s.lower().replace("'", ""))]

def regions(y, gap=0.16):
    """stretches of speech separated by at least `gap` seconds of quiet"""
    k = SR // 100; e = np.sqrt(np.mean(y[: len(y) // k * k].reshape(-1, k) ** 2, 1)); on = e > max(0.0015, np.percentile(e, 95) * 0.035); out = []
    for i in np.where(on)[0]:
        if out and i - out[-1][1] <= gap * 100: out[-1][1] = i + 1
        else: out.append([i, i + 1])
    return [(a * k, b * k) for a, b in out if b - a >= 7]

def main():
    ep, who, src = sys.argv[1:4]; E = f"{ROOT}/episodes/{ep}"; S = json.load(open(f"{E}/story.json", encoding="utf-8")); L = [l for l in S["lines"] if l["who"] == who]
    if src == "--script": return print("\n\n".join(l["say"] for l in L))
    import sherpa_onnx as so
    from scipy.signal import resample_poly
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout; y = np.frombuffer(raw, np.float32).copy(); R = regions(y)
    rec = so.OfflineRecognizer.from_whisper(encoder=f"{W}/tiny.en-encoder.int8.onnx", decoder=f"{W}/tiny.en-decoder.int8.onnx", tokens=f"{W}/tiny.en-tokens.txt", num_threads=4); memo = {}
    def hear(a, b):
        if (a, b) not in memo: x = resample_poly(y[max(0, R[a][0] - 1200): R[b][1] + 1200], 2, 3).astype(np.float32); s = rec.create_stream(); s.accept_waveform(16000, np.pad(x, (4800, 9600))); rec.decode_stream(s); memo[a, b] = words(s.result.text)
        return memo[a, b]
    def fit(l, a, b):                                      # 0..1: how well regions a..b say this line
        t = words(l["say"]); d = (R[b][1] - R[a][0]) / SR; guess = 0.25 + 0.36 * len(t)
        if d > guess * 1.9 + 0.7 or d < guess * 0.3: return 0
        return difflib.SequenceMatcher(None, " ".join(t), " ".join(hear(a, b))).ratio()
    loud = [float(np.sqrt(np.mean(y[a:b] ** 2))) for a, b in R]; mid = np.median(loud); cost = [0.01 if v < 0.3 * mid else 0.05 for v in loud]      # breaths are cheap to drop
    n, m = len(L), len(R); best = np.full((n + 1, m + 1), -1e9); best[0] = -np.concatenate([[0], np.cumsum(cost)]); back = {}     # best order-keeping match; skipped sounds cost a little
    for i in range(1, n + 1):
        for j in range(0, m + 1):
            best[i, j], back[i, j] = best[i - 1, j] - 0.3, ("missing",)
            if j and best[i, j - 1] - cost[j - 1] > best[i, j]: best[i, j], back[i, j] = best[i, j - 1] - cost[j - 1], ("skip",)
            for a in range(max(0, j - 7), j):
                if best[i - 1, a] < -1e8 or abs(a / m - (i - 1) / n) > 0.2: continue
                v = best[i - 1, a] + fit(L[i - 1], a, j - 1) - 0.02 * (j - 1 - a)
                if v > best[i, j]: best[i, j], back[i, j] = v, ("use", a)
    i, j, got = n, m, {}
    while i:
        s = back[i, j]
        if s[0] == "use": got[L[i - 1]["id"]] = (s[1], j - 1); i, j = i - 1, s[1]
        elif s[0] == "skip": j -= 1
        else: i -= 1
    out = f"{E}/voice/{who}"; os.makedirs(out, exist_ok=True); tempo = S["voices"][who].get("tempo", 1.12); bad = []
    for l in L:
        if l["id"] not in got: bad.append(l["id"]); print(f"  MISSING  {l['id']}: {l['say']}"); continue
        a, b = got[l["id"]]; q = fit(l, a, b); x = y[max(0, R[a][0] - 720): R[b][1] + 1200]; e = np.sqrt(np.convolve(x ** 2, np.ones(720) / 720, "same")); on = np.where(e > 0.06 * np.percentile(e, 95))[0]; x = x[max(0, on[0] - 960): on[-1] + 1440]; f = min(240, len(x) // 4); x = x.copy(); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        x *= 0.09 / np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2)); x = np.clip(x, -0.98, 0.98)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"rubberband=tempo={tempo}", "-ar", str(SR), f"{out}/{l['id']}.wav"], input=x.astype(np.float32).tobytes(), check=True)
        low = q < (0.6 if len(words(l["say"])) > 1 else 0.3)          # one-word lines are hard to hear out of context
        if low: bad.append(l["id"])
        print(f"  {'CHECK   ' if low else 'ok      '} {l['id']:10s} {R[a][0] / SR:6.2f}-{R[b][1] / SR:6.2f}s  match {q:.2f}  heard: {' '.join(hear(a, b))}")
    print(f"{n - len(bad)}/{n} lines good. " + (f"Re-record or check: {', '.join(bad)}" if bad else f'Set "recorded": true for {who} in story.json, then run narrate.py.'))

if __name__ == "__main__": main()
