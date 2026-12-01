#!/usr/bin/env bash
# Renders every Daylen launch-film deliverable into ./out
#   bash scripts/render-all.sh            # 1080p film, vertical, teaser, thumbnail
#   RENDER_4K=1 bash scripts/render-all.sh  # also the 3840×2160 master (slow without a GPU)
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p out

GL="${GL:-swangle}"            # use --gl=angle (or vulkan) on a machine with a GPU
CONC="${CONCURRENCY:-4}"
COMMON=(--codec=h264 --jpeg-quality=95 --audio-codec=aac --audio-bitrate=320k --color-space=bt709 --concurrency="$CONC" --gl="$GL")

echo "▶ score";        python3 audio/compose.py
echo "▶ 1080p film";   npx remotion render DaylenLaunch   out/daylen-launch-1080p.mp4 "${COMMON[@]}" --crf=16
echo "▶ vertical";     npx remotion render DaylenVertical out/daylen-vertical.mp4      "${COMMON[@]}" --crf=17
echo "▶ teaser";       npx remotion render DaylenTeaser   out/daylen-teaser-15s.mp4    "${COMMON[@]}" --crf=16
echo "▶ thumbnail";    npx remotion still  DaylenLaunch   out/daylen-thumbnail.png --frame=3180 --image-format=png --gl="$GL"
if [[ "${RENDER_4K:-0}" == "1" ]]; then
  # The film is laid out in a 1920×1080 design space; --scale=2 re-rasterizes every
  # vector, text and WebGL layer at 3840×2160 (images were captured at 3× for this).
  echo "▶ 4K master";  npx remotion render DaylenLaunch   out/daylen-launch-4k.mp4 "${COMMON[@]}" --scale=2 --crf=16
fi
echo "✓ done → out/"
