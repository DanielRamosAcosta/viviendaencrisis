#!/usr/bin/env bash
# Launches the Backlog.md MCP server with the standard asdf nodejs install (backlog.md is a global npm package there).
set -euo pipefail
NODE_BIN="$HOME/.asdf/installs/nodejs/26.14.0/bin"
[ -d "$NODE_BIN" ] && export PATH="$NODE_BIN:$PATH"
exec backlog mcp start
