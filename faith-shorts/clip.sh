#!/bin/sh
# quick test: render and mix only the first seconds of an episode:  EP=01-kitchen-floor ./clip.sh 10
cd "$(dirname "$0")" || exit 1
export EP="${EP:-01-kitchen-floor}"; B="episodes/$EP/build"; N="${1:-10}"
for p in 0 1 2 3; do node render.mjs --frames 0-$((N * 30)) --part $p/4 & done; wait
for p in 0 1 2 3; do echo "file 'patch_$p.mp4'"; done > "$B/patch.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$B/patch.txt" -c copy "$B/frames_clip.mp4" && python3 audio/mix.py "$EP" --clip "$N"
