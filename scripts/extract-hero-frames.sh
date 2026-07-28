#!/usr/bin/env bash
# Extracts public/hero.mp4 into the JPEG sequence the hero canvas scrubs, then
# rewrites FRAME_COUNT in HeroFrameCanvas.tsx so the constant can never drift
# from the files on disk.
#
# Stop the dev server before running: this deletes and recreates public/frames
# while Vite is watching it, which otherwise leaves the server serving 404s.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/public/hero.mp4"
COMPONENT="$ROOT/src/projects-page/components/HeroFrameCanvas.tsx"

if [[ ! -f "$SRC" ]]; then
  echo "error: $SRC not found" >&2
  exit 1
fi

echo "== ffprobe =="
ffprobe -v error -select_streams v:0 \
  -show_entries stream=duration,r_frame_rate,nb_frames,width,height \
  -of default=noprint_wrappers=1 "$SRC"

rm -rf "$ROOT/public/frames"
mkdir -p "$ROOT/public/frames"

ffmpeg -loglevel error -i "$SRC" \
  -vf "fps=24,scale=1920:-1" -q:v 3 \
  "$ROOT/public/frames/frame_%04d.jpg"

FRAME_COUNT=$(find "$ROOT/public/frames" -name 'frame_*.jpg' | wc -l | tr -d ' ')
echo "FRAME_COUNT=$FRAME_COUNT"

if [[ "$FRAME_COUNT" -lt 2 ]]; then
  echo "error: expected multiple frames, got $FRAME_COUNT" >&2
  exit 1
fi

# Rewrite just the constant, leaving the component untouched otherwise.
perl -0pi -e "s/export const FRAME_COUNT = \d+;/export const FRAME_COUNT = $FRAME_COUNT;/" "$COMPONENT"

echo "wrote FRAME_COUNT=$FRAME_COUNT into ${COMPONENT#"$ROOT/"}"
du -sh "$ROOT/public/frames"
