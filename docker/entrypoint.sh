#!/bin/sh
# Starts as root. On a native Linux engine, gives the node user the uid and gid of the clone's
# sandbox/ folder, so whatever the host user's uid, the files written there are theirs. On Docker
# Desktop the bind mount reports root or a uid the container can always write: nothing changes.
# Then gives node a git user name from DOJO_NAME (.env), so the dojo can suggest initials as the
# factory prefix. Without it, the participant types their prefix.
set -e
uid=$(stat -c %u /workspace/sandbox)
gid=$(stat -c %g /workspace/sandbox)
if [ "$uid" != 0 ] && [ "$uid" != "$(id -u node)" ]; then
  start=$(date +%s)
  groupmod -o -g "$gid" node
  usermod -o -u "$uid" -g "$gid" node
  find /home/node /workspace/dojo \( ! -uid "$uid" -o ! -gid "$gid" \) \
    -exec chown -h "$uid:$gid" {} +
  echo "dojo: node is now uid $uid gid $gid ($(( $(date +%s) - start ))s)"
fi
if [ -n "$DOJO_NAME" ]; then
  git config --file /home/node/.gitconfig user.name "$DOJO_NAME"
  chown node:node /home/node/.gitconfig
fi
exec "$@"
