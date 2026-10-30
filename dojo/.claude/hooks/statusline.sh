#!/bin/sh
# Dojo statusline (design D8): reads Claude Code's JSON on stdin.
exec node "$(dirname "$0")/statusline.mjs"
