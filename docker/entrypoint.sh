#!/bin/sh
# Gives the container a git user name from DOJO_NAME (.env), so the dojo can suggest initials
# as the factory prefix. Without it, the participant types their prefix.
set -e
if [ -n "$DOJO_NAME" ]; then
  git config --global user.name "$DOJO_NAME"
fi
exec "$@"
