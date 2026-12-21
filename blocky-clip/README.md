# Blocky clip: "Can 1 farmer stop 100 angry chickens?"

A 10-second vertical (720×1280, 30 fps) short in the blocky low-poly 3D style: box-built characters,
flat pastel sky and checkered grass, soft shadows, outlined karaoke captions and slammed-in stamp labels.
Everything is made in code. There is no AI video model, and nothing to download except npm packages and the offline voice.

Finished clip: [`out/blocky-chickens-10s.mp4`](out/blocky-chickens-10s.mp4)

## Rebuild

```bash
npm install
python3 audio/narrate.py   # voice (Kokoro am_adam, offline) + word timings -> build/
node render.mjs            # 300 frames in headless Chromium -> build/frames.mp4  (~95 s on CPU)
python3 audio/mix.py       # music + SFX + voice, ducked and mastered (-14 LUFS) -> out/blocky-chickens-10s.mp4
```

`node render.mjs --stills 0,120,250` writes single frames to `build/` for quick checks.

Needs Node 22, Python 3 with numpy, scipy and soundfile, ffmpeg, Playwright's Chromium, and the
aiTrends 2D studio plugin, whose voice, music and SFX tools are reused.

## Make another one

- **Words**: edit `LINES` in `audio/narrate.py`. Cuts and captions follow the narration lines automatically.
- **Shots**: `SHOTS` in `scene.js` (camera start/end, look-at point, field of view) and `act()` (poses and faces).
- **Labels**: the stamp and pill text is in `index.html`. When each one appears is set by `stamps` in `scene.js`.
- **Characters**: the farmer is articulated boxes, so `pose()` and `face()` animate him. The chickens are one
  merged box model drawn 100 times, which keeps crowds cheap.
