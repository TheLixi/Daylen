#!/usr/bin/env bash
# Re-render only some frame ranges of DaylenEvolution and splice them into the existing film
# (frame-exact, one re-encode). Resumable: finished segments are kept in out/evolution/patch.
#   bash scripts/render-evolution-patch.sh 255-690 780-1002 1920-2115 2220-2520
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=out/evolution
SRC=${SRC:-$OUT/daylen-evolution-tr-1080p.mp4}
P=$OUT/patch
mkdir -p "$P"
[ -d out/bundle ] || npx remotion bundle src/index.ts --out-dir=out/bundle
for r in "$@"; do
  f="$P/seg-$r.mp4"
  [ -s "$f" ] && continue
  echo "== segment $r"
  npx remotion render out/bundle DaylenEvolution "$f.tmp.mp4" --frames="$r" --muted \
    --codec=h264 --crf=12 --pixel-format=yuv420p --color-space=bt709 \
    --gl=swangle --concurrency=1 --timeout=240000 --image-format=jpeg --jpeg-quality=95
  mv "$f.tmp.mp4" "$f"
done
# splice: old film between the ranges, new segments inside them
inputs=(-i "$SRC"); fc=""; n=0; prev=0; idx=1
for r in "$@"; do
  a=${r%-*}; b=${r#*-}
  fc+="[0:v]trim=start_frame=$prev:end_frame=$a,setpts=PTS-STARTPTS[v$n];"; n=$((n+1))
  inputs+=(-i "$P/seg-$r.mp4"); fc+="[$idx:v]setpts=PTS-STARTPTS[v$n];"; n=$((n+1)); idx=$((idx+1))
  prev=$((b+1))
done
fc+="[0:v]trim=start_frame=$prev,setpts=PTS-STARTPTS[v$n];"; n=$((n+1))
for ((i=0;i<n;i++)); do fc+="[v$i]"; done
fc+="concat=n=$n:v=1:a=0[v]"
ffmpeg -y -loglevel error "${inputs[@]}" -i public/audio/evolution-score.wav -filter_complex "$fc" \
  -map "[v]" -map "$idx:a" -c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -r 60 \
  -c:a aac -b:a 320k -movflags +faststart -shortest "$OUT/daylen-evolution-tr-1080p.patched.mp4"
echo "== done"
