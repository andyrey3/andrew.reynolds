#!/bin/sh
# render the whole video with four browsers at once, then join the parts into build/frames.mp4
cd "$(dirname "$0")" || exit 1
rm -f build/part_*.mp4
for p in 0 1 2 3; do node render.mjs --part $p/4 & done; wait
for p in 0 1 2 3; do echo "file 'part_$p.mp4'"; done > build/parts.txt
ffmpeg -y -v error -f concat -safe 0 -i build/parts.txt -c copy build/frames.mp4 && echo "joined build/frames.mp4"
