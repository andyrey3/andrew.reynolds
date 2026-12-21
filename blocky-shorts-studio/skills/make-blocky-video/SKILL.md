---
name: make-blocky-video
description: Make a 10-second vertical short in the Blocky Shorts style. Everything is built from boxes in low-poly 3D (Three.js) with a pastel sky, checkered grass and soft shadows. It has a narrated five-shot formula (hook title, threat, reaction close-up, twist, payoff), karaoke captions, slammed-in stamp labels and generated music and SFX. It is all made in code and renders in about 2 minutes. Use when the user says "use the blocky plugin", "make a blocky video", "another video like the chickens one", "in my blocky style", or asks for a low-poly box-style short, reel or TikTok.
---

# Make a Blocky Shorts video

You make 10-second 9:16 shorts (720×1280, 30 fps) in one fixed look and one fixed story formula.
The user is usually not a developer. Do the technical work yourself and keep explanations short.

Before writing anything, look at `reference/style-sheet.jpg` (one frame per shot of the example) and
`reference/shot-1.jpg` … `shot-5.jpg`. That is the target look. `kit/` is a complete working project
(farmer vs 100 angry chickens). Every new video is a copy of it with a new story, cast and set.

## 1. Set up the project

1. Make a folder for the video: `blocky-videos/<slug>/` in the working folder, unless the user names another place.
   Copy everything in `kit/` into it (not `node_modules`/`build`) and run `npm install` there.
2. Needs: Node 18+, ffmpeg, Python 3.10+ with numpy, scipy and soundfile. `audio/narrate.py` installs sherpa-onnx
   and downloads the voice model once (~330 MB from GitHub, cached in `~/.cache/blocky-shorts`).
   `render.mjs` needs Playwright's Chromium. In Claude Code cloud sessions it is preinstalled, so don't reinstall it.
   On a fresh machine run `npm i -D playwright && npx playwright install chromium`.

## 2. Write the story (`story.json`) with the formula

Five narration lines, one per shot, 24–30 words in total. The voice must end by 9.6 s (narrate.py warns).

| Shot | Narration line | On screen | Camera recipe (`SHOTS` in scene.js) |
|---|---|---|---|
| 1 Hook | The question: "Can 1 X stop 100 Y?" / "What if X…?" | **Title card** in 3 lines (blue / white / pink), no captions. Hero shouting, fist up | Low angle, hero in lower 2/3: cam (0.25,1.3,7.8)→(0.1,1.5,6.4), look (0,3.5,0), fov 50 |
| 2 Threat | Stakes and escalation | **Pink stamp** "100 vs 1" style, slammed on the stakes word | Ground-level dolly, the crowd or threat charging the lens: cam (0,1.05,12.5)→(0,1.2,10.4), look (0,1.9,30), fov 56, light from the camera side |
| 3 Reaction | "So he…": the turn | **Red stamp** naming the plan ("SECRET WEAPON") | Face close-up pushing in. Shock face, then a determined squint on word 3: cam (0.25,3.2,3.5)→(0.05,3.15,2.4), look (0,2.88,0) |
| 4 Twist | The reveal, 3–5 words | **Green pill** naming the twist object | Over-the-shoulder action toward the threat: cam (1.9,3.7,-4.7)→(2.3,4.0,-5.5), look (0,1.7,8), fov 56 |
| 5 Payoff | 2–3 word punchline ("GG. EZ.") | **Three gold stars** pop in on the words | High telephoto wide, hero celebrating above the crowd: cam (6.5,17,25)→(5.5,15.5,22.5), look (0,1.6,3.2), fov 32 |

Cuts land 0.1 s before each narration line, automatically.

`story.json` fields:
- `slug`: output file name. `total`: 10.
- `lines[]`: `say` (what the voice reads; numbers as words) and `show` (caption text, CAPS). Both need the **same word count**,
  e.g. say "one" with show "1", but say "a hundred" (two words) needs show "A HUNDRED" (also two words).
- `lexicon`: phonemes for words the voice doesn't know. narrate.py adds plurals by itself and stops with a list for
  anything else. Copy phonemes from a similar word in the model's `lexicon-us-en.txt`.
- `title[]`: three lines `{text, color, word}`. `word` = the index of the line-1 word that pops it in. Keep each line
  ≤ 19 characters (56 px font, 720 px wide). Colors: `#5ec4ff`, `#ffffff`, `#ff8fca`.
- `stamps[]`: `{shot (1-5), text, kind: pink|red|pill, line, word, plus?, top (px), tilt (deg)}`. One each in shots 2, 3 and 4.
- `stars`: `{line: 4}` for the payoff stars, or `null`.
- `music`: `{bpm: 112, key: "C", db: -21, seed}`. `db` is the music level before ducking: -17 is louder, -24 is quieter.
- `voice`: `{name: "am_adam", speed: 1.08}`. Other narrators: am_michael, am_eric, bm_george.
- `sfx[]`: story sounds on top of the automatic ones (title pops, cut whooshes, stamp hits, star dings):
  `{name, at: {cut: n} | {line, word}, plus?, gain (dB), pitch?, jitter?, count?, spread (s)?, gainJitter?, dur?}`.
  Names: pop, whoosh, hit, swish, tick, ding, cluck, rumble, boing (see `audio/sound.py`). A crowd is `count` copies
  spread over `spread` seconds.

Show the user the five lines and labels in one short message, then keep going unless they object.

## 3. Build the cast, set and shots (`scene.js`)

Change only the sections marked **REWRITE**. Leave the **KEEP** sections (renderer, builders, overlays, seek) as they are.

Style rules for everything you build:
- **Only boxes** (`box(w,h,d,color,x,y,z,parent)`), plus flat-shaded cones (pine trees), icosahedrons (bushes,
  clouds, hills) and extruded triangles (gables). No textures except the ground checker. No outlines.
- **Palette**: sky gradient `#6cbcf2 → #a8dbf8 → #d8f1fd`. Grass checker `#a2e07e`/`#95d672` (4-unit tiles), sand path `#ecd9a2`.
  Trees `#4cae5c`/`#3f9a52`, trunks `#8a5a34`. Skin `#f1c095`. Saturated primaries for clothes and props.
- **Light**: hemisphere 1.9 plus sun 2.4 with soft shadows (already set up). Light faces from the camera side: per-shot
  `sunOff` with a negative z when the camera looks toward +z.
- **Hero** (about 4.2 units tall, faces +z): legs, a torso box, arm groups pivoting at the shoulders, and a big head
  cube (~27% of height). The face is thin boxes on the head's front: white eyes with black pupils, dark brow
  bars, a nose block, and a dark-red mouth box scaled in y to open, plus a teeth strip. Give them one signature accessory
  (a hat, cap or helmet). `pose({armL, armR, legL, legR, head, hop, turn})` and
  `face({mouth, eye, brow, browY, look, sweat})` animate them:
  - shout: `{mouth: 0.55–1 flapping, brow: 1}` | shock: `{mouth: .75, brow: -.9, browY: .6, eye: 1.35, sweat}`
  - determined: `{mouth: .05, brow: 1.1, eye: .78, look: 1}` | happy: `{mouth: .6, brow: -.3, browY: .4}`
  - fist up: `armR: [0,0,2.6]` | victory: `armL: [0,0,-2.55], armR: [0,0,2.55]` | throw: armR x 0 → 0.9 → -2.2
- **Crowd** (the "100"): one model merged from `piece()` boxes with vertex colors and drawn as an `InstancedMesh`.
  It must stay cheap. About 40% of hero height. Give them angry V brows. Run cycle: hop `|sin(11t)|·0.34`, lean 0.18,
  wobble. Each one has a target spot and an idle animation once it arrives. `frustumCulled = false`.
- **Set**: one landmark (the example has a red barn), a fence line, a sand path for the action, trees in a ring,
  far hills and clouds. Keep the action lane clear of trees.
- Every frame must be a pure function of `t` (seeded `rnd()` only, never `Math.random()` or clocks).

## 4. Narrate, check, render, mix

```bash
npm run voice    # build/vo.wav + build/timings.json (~5 s after the first run)
npm run stills   # build/still_40,120,185,250,290.jpg: one per shot (~10 s)
npm run render   # build/frames.mp4: 300 frames (~75-95 s)
npm run mix      # out/<slug>.mp4 (~4 s)
```

Check the stills before the full render. Tile them side by side
(`ffmpeg -i still_40.jpg … -filter_complex hstack=5`) and look for these problems:
- The title fits (no letters cut at the edges), and captions don't cover the hero's mouth (lower the close-up's look-at y).
- No empty bottom third in the threat shot. If there is one, move the camera closer to the crowd.
- Crowd and faces are lit, not grey (sunOff from the camera side).
- In the payoff wide, the crowd doesn't fill the lens and the hero is clearly visible under the stars (go further and longer lens).
- Particles spread out and don't fly as one clump (wider random velocities).

After the mix, make a contact sheet of the final video (`fps=1.4,scale=200:-1,tile=7x2`) and check loudness
(`ebur128`: about -15 LUFS, peak -1 dBFS). Then send the MP4 to the user. If the folder is in a git repository, commit it.

## Files

| File | What it is |
|---|---|
| `kit/story.json` | Words, title, stamps, stars, music and story SFX: the only file that changes for the text |
| `kit/scene.js` | Engine (KEEP) plus the example cast, set and shots (REWRITE) |
| `kit/index.html` | Fonts (Lilita One, Montserrat 900) and the CSS for title, captions, stamps and stars |
| `kit/render.mjs` | Headless Chromium frame-by-frame render into ffmpeg (`--stills a,b,c` for checks) |
| `kit/audio/narrate.py` | Offline voice (Kokoro am_adam) plus word timings, with a dictionary check |
| `kit/audio/sound.py` | Music bed and effects library, generated in code |
| `kit/audio/mix.py` | Automatic formula cues plus story SFX, music ducking, mastering and mux |
| `reference/` | Style frames of the example, one per shot |
