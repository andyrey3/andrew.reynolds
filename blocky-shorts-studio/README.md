# Blocky Shorts Studio

Say **"use the blocky plugin to make a video about …"** and Claude builds a vertical short in this style:

![style](skills/make-blocky-video/reference/style-sheet.jpg)

- Box-built low-poly 3D characters and sets (Three.js), with a pastel sky, checkered grass and soft shadows
- A four-step script over five shots: **the stakes** → (a 0.8 s break) → **the big question** → **the head fake**
  (setup, a 0.8 s dramatic pause, then the snap) → **the re-hook**
- The head fake is read energized and excited: the same narrator, pitched up with a livelier swing, faster and louder,
  and the music drops away in the pause before the snap
- Karaoke captions, slammed-in stamp labels and payoff stars
- Offline narrator voice (Kokoro, Apache-2.0), plus music and sound effects generated in code (no licensing issues)
- 720×1280, 30 fps; the length follows the script (never over 3 minutes)

The skill is `make-blocky-video`. `kit/` is a complete example project (farmer vs 100 angry chickens) that each new
video starts from, and `examples/pigeons-vs-new-car/` is a full four-step example. The words, beats, title, labels and
sounds live in `story.json`.
