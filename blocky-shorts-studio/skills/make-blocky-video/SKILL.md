---
name: make-blocky-video
description: Make a vertical short in the Blocky Shorts style. Everything is built from boxes in low-poly 3D (Three.js) with a pastel sky, checkered grass and soft shadows. The script always follows four steps (the stakes, the big question, the head fake read energized with a dramatic pause before the snap, the re-hook) over five shots, with karaoke captions, slammed-in stamp labels, an offline narrator and generated music and SFX. It is all made in code; the length follows the script (never over 3 minutes). Use when the user says "use the blocky plugin", "use this plugin to make a video", "make a blocky video", "another video like the chickens/pigeons one", "in my blocky style", or asks for a low-poly box-style short, reel or TikTok.
---

# Make a Blocky Shorts video

You make 9:16 shorts (720×1280, 30 fps) in one fixed look and one fixed script formula (four steps).
The user is usually not a developer. Do the technical work yourself and keep explanations short.

Before writing anything, look at `reference/style-sheet.jpg` (one frame per shot of the example) and
`reference/shot-1.jpg` … `shot-5.jpg`. That is the target look. `kit/` is a complete working project
(farmer vs 100 angry chickens). Every new video is a copy of it with a new story, cast and set.

## 1. Set up the project

1. Make a folder for the video: `blocky-videos/<slug>/` in the working folder, unless the user names another place.
   Copy everything in `kit/` into it (not `node_modules`/`build`) and run `npm install` there.
2. Needs: Node 18+, ffmpeg, Python 3.10+ with numpy, scipy and soundfile. `audio/narrate.py` installs sherpa-onnx and
   praat-parselmouth (for the excited head-fake delivery) and downloads the voice model once (~330 MB from GitHub, cached in `~/.cache/blocky-shorts`).
   `render.mjs` needs Playwright's Chromium. In Claude Code cloud sessions it is preinstalled, so don't reinstall it.
   On a fresh machine run `npm i -D playwright && npx playwright install chromium`.

## 2. Write the script (`story.json`) with the four steps

Every script follows four steps, in this order, across five narration lines (one per shot), about 22–30 words.
**Never shorten the script to hit a length.** The video length follows the narration: it ends 1.2 s after the last word
(`total: "auto"`). The user's Shorts can run up to just under 3 minutes; narrate.py warns only past 2:59.

| Shot | Step (`beat`) | What the line does | Example (pigeons) | On screen | Camera recipe (`SHOTS` in scene.js) |
|---|---|---|---|---|---|
| 1 | **The stakes** (`stakes`) | What the hero stands to lose. Specific and personal (years, money, love) | "He saved five years for this car." | **Title card** in 3 lines (blue / white / pink) asking the matchup ("HIS NEW CAR / VS / 100 PIGEONS?"), no captions. Hero proud or shouting | Low angle, hero in lower 2/3: cam (0.25,1.3,7.8)→(0.1,1.5,6.4), look (0,3.5,0), fov 50 |
| – | **Break** (automatic) | 0.8 s of quiet after the stakes so they land before the question. The music keeps playing | | The title card holds, then a whoosh into the cut | |
| 2 | **The big question** (`question`) | The question the viewer now has to see answered: "What happens when…?", "Can one…?" Put the big number in it | "What if a hundred pigeons poop on it?" | **Pink stamp** ("100 vs 1") on the number word. The threat arrives | Ground-level dolly, the threat charging the lens: cam (0,1.05,12.5)→(0,1.2,10.4), look (0,1.9,30), fov 56, light from the camera side |
| 3 | **The head fake: setup** (`fake-setup`) | The obvious, sensible move, so the viewer thinks they know what comes next | "He calmly grabs a sponge." | **Red stamp** naming the fake plan ("STAY CALM"). Face close-up acting it out, then the eyes snap open in the pause | Face close-up pushing in: cam (0.25,3.2,3.5)→(0.05,3.15,2.4), look (0,2.88,0) |
| – | **Dramatic pause** (automatic) | 0.8 s of silence. The music drops away, then a whoosh into the cut | | Hold on the face: this is where the expression flips | |
| 4 | **The head fake: snap** (`fake-snap`) | The twist that breaks the expectation. 2–4 words: a reversal word, then the twist ("Nope. The AK.", "Nah. Popcorn.") | "Nope. The AK." | **Green pill** naming the twist object. Put a `hit` sfx on `{cut: 3}` | Over-the-shoulder action toward the threat: cam (1.9,3.7,-4.7)→(2.3,4.0,-5.5), look (0,1.7,8), fov 56 |
| 5 | **The re-hook** (`rehook`) | Land the win, then open a new loop: a bigger threat or a "but…" so they rewatch or follow. 4–6 words | "But they called for backup." | The hero celebrates, then the new threat shows up and he turns in shock. **Red stamp** "PART 2?" on the last word (or `stars` for a clean win with no sequel) | High telephoto wide, hero above the action: cam (6.5,17,25)→(5.5,15.5,22.5), look (0,1.6,3.2), fov 32 |

Cuts land 0.1 s before each narration line, automatically.

**Pacing:** lines are normally 0.22 s apart. There are two **0.8 s pauses**: a break between the stakes and the big question, and the dramatic pause inside the
head fake. Both come from the `beat` labels. Keep them at 0.8 s and let the video run longer instead.

**The head fake has to sound energized and excited.** That is automatic from the `beat` labels. The setup is read
**excited**: 2 semitones higher, a 1.5× wider pitch swing, 10% faster, 2.5 dB louder and brighter. Then comes the
**0.8 s dramatic pause** with the music dropped to -14 dB. The snap is read **hype**: 3 semitones higher, 1.8× pitch swing,
14% faster and 4 dB louder, and the music slams back in on it. It is the same narrator getting hyped, not a new voice.
Write the setup with energy too ("He grabs a sponge like a pro!" style rather than a flat statement). Keep the pause at
0.6 s or longer, and act the beat in the scene: hold the setup pose through the pause and flip the face near its end.

`story.json` fields:
- `slug`: output file name. `total`: `"auto"` (the length follows the narration) or a fixed number of seconds.
- `lines[]`: `beat` (stakes | question | fake-setup | fake-snap | rehook), `say` (what the voice reads; numbers as words)
  and `show` (caption text, CAPS). `say` and `show` need the **same word count**, e.g. say "one" with show "1", but say
  "a hundred" (two words) needs show "A HUNDRED" (also two words).
  Optional per line: `delivery` (normal | excited | hype, or a dict of the `DELIVERY` fields in narrate.py) and `pause`
  (seconds of silence before the line), to override what the beat sets (only when the user asks for different timing).
- `lexicon`: phonemes for words the voice doesn't know. narrate.py adds plurals by itself and stops with a list for
  anything else. Copy phonemes from a similar word in the model's `lexicon-us-en.txt` (e.g. "AK": `ˈ A k ˈ A`).
- `title[]`: three lines `{text, color, word}`. `word` = the index of the line-1 word that pops it in. Keep each line
  ≤ 19 characters (56 px font, 720 px wide). Colors: `#5ec4ff`, `#ffffff`, `#ff8fca`.
- `stamps[]`: `{shot (1-5), text, kind: pink|red|pill, line, word, plus?, top (px), tilt (deg)}`. One each in shots 2–5.
- `stars`: `{line: 4}` for payoff stars, or `null` when shot 5 ends on a re-hook stamp.
- `music`: `{bpm: 112, key: "C", db: -21, seed}`. `db` is the music level before ducking: -17 is louder, -24 is quieter.
- `voice`: `{name: "am_adam", speed: 1.08}`. Other narrators: am_michael, am_eric, bm_george.
- `sfx[]`: story sounds on top of the automatic ones (title pops, cut whooshes, stamp hits, star dings, the pause drop):
  `{name, at: {cut: n} | {line, word}, plus?, gain (dB), pitch?, jitter?, count?, spread (s)? | step (s)?, gainJitter?, dur?}`.
  Names: pop, whoosh, hit, swish, tick, ding, cluck, rumble, boing, bang, splat, coo, flap (see `audio/sound.py`).
  A crowd is `count` copies at random times over `spread` seconds. A steady burst (gunfire, footsteps, drums) is
  `count` copies exactly `step` seconds apart.

`examples/pigeons-vs-new-car/` has a full four-step script (`story.json`) and its scene (`scene.js`: a flock, a rifle with
muzzle flash and shell casings, and a giant boss reveal for the re-hook) with `preview.jpg`. The kit's chickens story
is the engine example: its script came before the four steps (it opens on the question and ends on a payoff), and
only its head fake follows the new rules.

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
npm run stills   # build/still_<frame>.jpg: the middle of each shot + the end of the head-fake pause (~10 s)
npm run render   # build/frames.mp4: 30 frames per second of video (about 8 s of rendering per second)
npm run mix      # out/<slug>.mp4 (~4 s)
```

Check the stills before the full render. Tile them side by side
(`ffmpeg -i still_a.jpg -i still_b.jpg … -filter_complex hstack=6`) and look for these problems:
- The title card is fully in and readable during the stakes break, before the cut to shot 2.
- The head fake reads: at the end of the pause the hero's face has flipped (eyes snap open, shock or anger), and the snap
  shot shows the twist object clearly.
- The title fits (no letters cut at the edges), and captions don't cover the hero's mouth (lower the close-up's look-at y).
- No empty bottom third in the threat shot. If there is one, move the camera closer to the crowd.
- Crowd and faces are lit, not grey (sunOff from the camera side).
- In the payoff wide, the crowd doesn't fill the lens and the hero is clearly visible under the stars (go further and longer lens).
- Particles spread out and don't fly as one clump (wider random velocities).

After the mix, make a contact sheet of the final video (`fps=1.4,scale=200:-1,tile=7x2`) and check loudness
(`ebur128`: about -14 LUFS, peak -1 dBFS). Listen-check by numbers: the head-fake lines should measure higher and louder
than the others (narrate.py prints each line's delivery) and the pause should be near-silent apart from the whoosh. Then send the MP4 to the user. If the folder is in a git repository, commit it.

## Files

| File | What it is |
|---|---|
| `kit/story.json` | Words, title, stamps, stars, music and story SFX: the only file that changes for the text |
| `kit/scene.js` | Engine (KEEP) plus the example cast, set and shots (REWRITE) |
| `kit/index.html` | Fonts (Lilita One, Montserrat 900) and the CSS for title, captions, stamps and stars |
| `kit/render.mjs` | Headless Chromium frame-by-frame render into ffmpeg (`--stills a,b,c` for checks) |
| `kit/audio/narrate.py` | Offline voice (Kokoro am_adam), head-fake delivery and pauses, word timings, dictionary check |
| `kit/audio/sound.py` | Music bed and effects library, generated in code |
| `kit/audio/mix.py` | Automatic formula cues (including the head-fake music drop), story SFX, ducking, mastering and mux |
| `examples/pigeons-vs-new-car/` | A full four-step video: `story.json`, `scene.js` and a `preview.jpg` contact sheet |
| `reference/` | Style frames of the chickens example, one per shot |
