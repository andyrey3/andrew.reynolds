#!/bin/sh
# redo a stretch of frames after a fix and put it into the finished picture:  EP=01-kitchen-floor ./patch.sh 800 910
cd "$(dirname "$0")" || exit 1
export EP="${EP:-01-kitchen-floor}"; B="episodes/$EP/build"
for p in 0 1 2 3; do node render.mjs --frames $1-$2 --part $p/4 & done; wait
for p in 0 1 2 3; do echo "file 'patch_$p.mp4'"; done > "$B/patch.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$B/patch.txt" -c copy "$B/patch.mp4"
ffmpeg -y -v error -i "$B/frames.mp4" -i "$B/patch.mp4" -filter_complex "[0:v]split[a][b];[a]trim=end_frame=$1,setpts=PTS-STARTPTS[x];[1:v]setpts=PTS-STARTPTS[y];[b]trim=start_frame=$2,setpts=PTS-STARTPTS[z];[x][y][z]concat=n=3[v]" -map "[v]" -r 30 -c:v libx264 -preset veryfast -crf 16 "$B/frames_new.mp4" && mv "$B/frames_new.mp4" "$B/frames.mp4" && echo "patched frames $1-$2"
