# Blocky Shorts Studio

Say **"use the blocky plugin to make a video about …"** and Claude builds a 10-second vertical short in this style:

![style](skills/make-blocky-video/reference/style-sheet.jpg)

- Box-built low-poly 3D characters and sets (Three.js), with a pastel sky, checkered grass and soft shadows
- A five-shot formula: hook title → threat → reaction close-up → twist → payoff
- Karaoke captions, slammed-in stamp labels and payoff stars
- Offline narrator voice (Kokoro, Apache-2.0), plus music and sound effects generated in code (no licensing issues)
- 720×1280, 30 fps, renders in about 2 minutes on a CPU

The skill is `make-blocky-video`. `kit/` is a complete example project (farmer vs 100 angry chickens) that each new
video starts from. The words, title, labels and sounds live in `story.json`.
