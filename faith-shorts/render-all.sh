#!/bin/sh
# render a whole episode with four browsers at once, then join the parts:  EP=01-kitchen-floor ./render-all.sh
cd "$(dirname "$0")" || exit 1
export EP="${EP:-01-kitchen-floor}"; B="episodes/$EP/build"
rm -f "$B"/part_*.mp4
for p in 0 1 2 3; do node render.mjs --part $p/4 & done; wait
for p in 0 1 2 3; do echo "file 'part_$p.mp4'"; done > "$B/parts.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$B/parts.txt" -c copy "$B/frames.mp4" && echo "joined $B/frames.mp4"
