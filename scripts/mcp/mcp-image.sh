#!/usr/bin/env bash
# Launches the mcp-image MCP server (Gemini image generation) for this project.
# Reads GEMINI_API_KEY from the environment or from ~/.secrets/environment/GEMINI_API_KEY.
# Uses the standard asdf nodejs install and the official npm registry.
set -euo pipefail
NODE_BIN="$HOME/.asdf/installs/nodejs/26.14.0/bin"
[ -d "$NODE_BIN" ] && export PATH="$NODE_BIN:$PATH"
if [ -z "${GEMINI_API_KEY:-}" ] && [ -r "$HOME/.secrets/environment/GEMINI_API_KEY" ]; then
  GEMINI_API_KEY="$(cat "$HOME/.secrets/environment/GEMINI_API_KEY")"
fi
export GEMINI_API_KEY
ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
export IMAGE_OUTPUT_DIR="${IMAGE_OUTPUT_DIR:-$ROOT/assets/generated}"
export IMAGE_QUALITY="${IMAGE_QUALITY:-balanced}"
mkdir -p "$IMAGE_OUTPUT_DIR"
exec npx --yes --registry=https://registry.npmjs.org/ mcp-image@0.19.0
