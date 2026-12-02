#!/usr/bin/env bash
# DAYLEN — The Next Evolution: final render + teaser cut + thumbnail.
#   bash scripts/render-evolution.sh            # everything
#   SKIP_FILM=1 bash scripts/render-evolution.sh # re-cut teaser/thumbnail from an existing film
# Needs: node deps (npm ci), ffmpeg, python3 + numpy/scipy (for the score).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=out/evolution
mkdir -p "$OUT"

# 1) original score (deterministic; writes public/audio/evolution-score.wav + teaser mix)
python3 audio/evolution.py

# 2) the film: 1080×1920, 60 fps, H.264 high quality, AAC 320k.
#    WebGL runs on SwiftShader in headless Chrome; one tab is fastest (the GPU is emulated).
if [ -z "${SKIP_FILM:-}" ]; then
  npx remotion render src/index.ts DaylenEvolution "$OUT/daylen-evolution-tr-1080p.mp4" \
    --codec=h264 --crf=16 --pixel-format=yuv420p --color-space=bt709 \
    --audio-codec=aac --audio-bitrate=320k \
    --gl=swangle --concurrency=1 --timeout=240000 --image-format=jpeg --jpeg-quality=95
fi

# 3) 15 s teaser: evolution (6–9 s) + orbit (11–15 s) + masterpiece & signature (37–45 s),
#    cut on the beat; its audio is the score's matching segments (crossfaded in evolution.py).
ffmpeg -y -loglevel error -i "$OUT/daylen-evolution-tr-1080p.mp4" -i public/audio/evolution-teaser.wav -filter_complex \
  "[0:v]trim=6:9,setpts=PTS-STARTPTS[a];[0:v]trim=11:15,setpts=PTS-STARTPTS[b];[0:v]trim=37:45,setpts=PTS-STARTPTS[c];[a][b][c]concat=n=3:v=1:a=0[v]" \
  -map "[v]" -map 1:a -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -r 60 -c:a aac -b:a 320k -movflags +faststart -shortest "$OUT/daylen-evolution-teaser-15s.mp4"

# 4) thumbnail: the hero frame ("Daha Daylen." over the three devices)
ffmpeg -y -loglevel error -ss "${THUMB_AT:-41.2}" -i "$OUT/daylen-evolution-tr-1080p.mp4" -frames:v 1 "$OUT/daylen-evolution-thumbnail.png"

ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,channels,sample_rate -show_entries format=duration -of compact "$OUT/daylen-evolution-tr-1080p.mp4"
ls -lh "$OUT"
