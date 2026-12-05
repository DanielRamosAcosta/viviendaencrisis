#!/usr/bin/env bash
# Renders every Mermaid diagram (docs/diagrams/**/*.mmd) into the PNGs used by the memoir.
#   architecture/*, use-cases/*  -> docs/memory/images/<name>.png
#   user-flows/*                 -> docs/memory/images/user-flows/<name>.png
# Requires mmdc (@mermaid-js/mermaid-cli). Extra mmdc flags can be passed via MMDC_ARGS.
set -euo pipefail
ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
IMG="$ROOT/docs/memory/images"
MMDC="${MMDC:-mmdc}"
find "$ROOT/docs/diagrams" -name '*.mmd' | sort | while read -r src; do
  name="$(basename "$src" .mmd)"
  case "$src" in
    */user-flows/*) out="$IMG/user-flows/$name.png" ;;
    *) out="$IMG/$name.png" ;;
  esac
  # User flows use a compact, large-font config so they stay legible when printed.
  cfg=()
  [[ "$src" == */user-flows/* ]] && cfg=(-c "$ROOT/docs/diagrams/user-flows/mermaid.config.json")
  # Architecture and use-case diagrams use a shared large-font config (>= ~7 pt once printed
  # at page width); the ER diagram has its own wider config because tables are wide.
  [[ "$src" == */architecture/* || "$src" == */use-cases/* ]] && cfg=(-c "$ROOT/docs/diagrams/mermaid.config.json")
  [[ "$src" == */data-model.mmd ]] && cfg=(-c "$ROOT/docs/diagrams/architecture/data-model.config.json")
  mkdir -p "$(dirname "$out")"
  echo "render $src -> ${out#$ROOT/}"
  # shellcheck disable=SC2086
  "$MMDC" -i "$src" -o "$out" -b white -s 2 "${cfg[@]}" ${MMDC_ARGS:-}
  cp "$out" "${src%.mmd}.png"
done
