#!/usr/bin/env bash
# Resumable render of DaylenEvolution: 300-frame chunks (video only) kept in out/evolution/parts,
# then joined losslessly and muxed with the score. Re-run to resume after an interruption.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=out/evolution
PARTS=$OUT/parts
mkdir -p "$PARTS"
TOTAL=2700
STEP=${STEP:-300}
[ -d out/bundle ] || npx remotion bundle src/index.ts --out-dir=out/bundle
for ((a = 0; a < TOTAL; a += STEP)); do
  b=$((a + STEP - 1)); [ $b -ge $TOTAL ] && b=$((TOTAL - 1))
  f=$(printf "%s/part-%04d.mp4" "$PARTS" "$a")
  [ -s "$f" ] && continue
  echo "== chunk $a-$b"
  npx remotion render out/bundle DaylenEvolution "$f.tmp.mp4" --frames=$a-$b --muted \
    --codec=h264 --crf=16 --pixel-format=yuv420p --color-space=bt709 \
    --gl=swangle --concurrency=1 --timeout=240000 --image-format=jpeg --jpeg-quality=95
  mv "$f.tmp.mp4" "$f"
done
ls "$PARTS"/part-*.mp4 | sed "s|^$PARTS/|file '|; s|$|'|" > "$PARTS/list.txt"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$PARTS/list.txt" -i public/audio/evolution-score.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart -shortest "$OUT/daylen-evolution-tr-1080p.mp4"
echo "== done"
