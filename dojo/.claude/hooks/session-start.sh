#!/bin/sh
# SessionStart hook (design D8): one line of context telling where the participant stands.
exec node "$(dirname "$0")/session-start.mjs"
