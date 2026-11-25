#!/usr/bin/env bash
# Builds the PEC3 delivery package as required by the course statement.
#
# Output (in delivery/):
#   PAC3_Ramos_Acosta_Daniel/
#     documentacion/
#       PAC3_mem_Ramos_Acosta_Daniel.pdf
#       PAC3_video_Ramos_Acosta_Daniel.mp4
#       PAC3_checklist_Ramos_Acosta_Daniel.md
#     proyecto/
#       PAC3_prj_Ramos_Acosta_Daniel.zip   (source of the whole monorepo at HEAD, via git archive)
#   PAC3_Ramos_Acosta_Daniel.zip
#
# Usage: bash scripts/build-pec3-delivery.sh <memoir.pdf> <video.mp4>
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME="Ramos_Acosta_Daniel"
OUT="$ROOT/delivery"
PKG="$OUT/PAC3_${NAME}"
MEM_PDF="${1:?memoir PDF path required}"
VIDEO="${2:?video MP4 path required}"

for f in "$MEM_PDF" "$VIDEO"; do [[ -f "$f" ]] || { echo "ERROR: missing $f"; exit 1; }; done

rm -rf "$PKG" "$OUT/PAC3_${NAME}.zip"
mkdir -p "$PKG/documentacion" "$PKG/proyecto"

cp "$MEM_PDF" "$PKG/documentacion/PAC3_mem_${NAME}.pdf"
cp "$VIDEO" "$PKG/documentacion/PAC3_video_${NAME}.mp4"
cp "$ROOT/docs/checklist_es.md" "$PKG/documentacion/PAC3_checklist_${NAME}.md"

# Project source: tracked files at HEAD (no node_modules, builds or secrets), without course material
git -C "$ROOT" archive --format=zip --prefix="PAC3_prj_${NAME}/" \
  -o "$PKG/proyecto/PAC3_prj_${NAME}.zip" HEAD \
  -- . ':!docs/classroom' ':!delivery'

( cd "$OUT" && zip -r -q "PAC3_${NAME}.zip" "PAC3_${NAME}" )

echo "Package ready: $OUT/PAC3_${NAME}.zip ($(du -sh "$OUT/PAC3_${NAME}.zip" | cut -f1))"
unzip -l "$OUT/PAC3_${NAME}.zip" | tail -n +4 | head -n -2
