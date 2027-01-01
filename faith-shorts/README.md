# Faith shorts

Vertical dialogue shorts: one honest struggle, one seat next to Jesus, one verse. Everything is made in code: characters,
sets, voices, music and effects. No subscriptions, no downloaded footage.

| Episode | Question | File |
|---|---|---|
| 1. Kitchen floor | Does God leave when you're depressed? | `out/01-does-god-leave-when-youre-depressed.mp4` |

## The formula (about 90 seconds)

1. **Hook, first second.** The question people are scared to ask out loud, in two lines, white and gold.
2. **He's already there.** Jesus answers from somewhere ordinary, calm and a little funny.
3. **A Bible story told plainly**, with quick picture cutaways.
4. **A thing in the room** becomes the picture of the message (episode 1: the bent sunflower). It changes for the rest of the video.
5. **The real sentence.** The struggler finally says what hurts. Leave a long pause before it.
6. **A small next step** with a real person in it: a text, a call, a counselor.
7. **Callback joke**, then the verse, "send this to someone", and the help card.

## Rules for depression episodes

- Never say or hint that depression is weak faith, a sin, or fixed by praying harder.
- Jesus never lectures. He listens, tells the truth in one line, and stays.
- Getting help (friend, counselor, doctor, medicine) is shown as good and normal.
- Always end on the help card. Never show or describe self-harm.
- Quote verses word for word and name the translation. Words Jesus says that are not Scripture must fit Scripture.

## Next episodes

| # | Hook | Where | Picture in the room | Bible story | The line | Small step | Verse (read it in your Bible before quoting) |
|---|---|---|---|---|---|---|---|
| 2 | Is it a sin to take antidepressants? | Pharmacy line | His glasses, which he never feels guilty about | The Samaritan pours oil and wine on the wounds | "I made medicine out of mud once." | Pick up the prescription | Luke 10:34 |
| 3 | Why can't I feel God anymore? | Car wash, everything dark and loud | The sun is still up outside the suds | Psalm 88, the prayer that ends in the dark | "I put that one in the book on purpose." | Say one honest sentence out loud | Psalm 139:12 |
| 4 | I'm smiling but I'm not okay | Church lobby, name tag says "I'm good!" | The name tag gets rewritten | Jesus cries at Lazarus's tomb, minutes before the miracle | "I knew how it ended. I still cried." | Tell one person the real answer | John 11:35 |
| 5 | I can't even do my laundry | Laundry mountain on a bed | Jesus folds one sock | Manna: only enough for today | "I never asked for tomorrow's." | One small task, then rest | Lamentations 3:22-23 |
| 6 | Would anyone notice if I stopped showing up? | Empty bus, last stop | A seat with his name on it | The shepherd leaves 99 to find one | "I can count to one." | Answer the missed call | Luke 15:4 |

## Make one

```
npm install                         # once
cp -r episodes/01-kitchen-floor episodes/02-pharmacy      # then edit story.json and scene.js
python3 audio/narrate.py 02-pharmacy                      # voices and word timing
EP=02-pharmacy node render.mjs --stills auto              # one picture per camera cut, to check first
EP=02-pharmacy ./clip.sh 10                               # quick test of the first 10 seconds
EP=02-pharmacy ./render-all.sh                            # all frames
EP=02-pharmacy ./patch.sh 800 910                         # optional: redo only these frames after a fix
python3 audio/mix.py 02-pharmacy                          # music, sound and the finished MP4 in out/
```

To use a narrator recorded elsewhere (Google AI Studio's Achird, for example): run
`python3 audio/import_voice.py 01-kitchen-floor JESUS --script`, record those lines in one take, then
`python3 audio/import_voice.py 01-kitchen-floor JESUS take.wav` and set `"recorded": true` for that speaker in story.json.

- `episodes/*/story.json`: the script, pauses, voices, title, verse, help card, sound cues.
- `episodes/*/scene.js`: cast, camera shots, faces and acting for that episode.
- `people.js` makes characters (`makePerson`), `sets.js` has the places and props, `show.js` has captions, cuts and end cards.
- Voices: Kokoro-82M (Apache-2.0), run offline. Font: Pixelify Sans (OFL).
