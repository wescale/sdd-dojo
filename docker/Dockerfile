# SDD Dojo, Docker mode: the dojo and a pinned Claude Code, isolated from the host.
# Built by `docker compose up -d` from the repository root (see README, « Avec Docker »).
# The container starts as root (compose `user: root`) so the entrypoint can align node's uid;
# terminals are shells opened as node with `docker compose exec -u node dojo bash`.
FROM node:22-bookworm-slim

ARG CLAUDE_VERSION=2.1.316

# git for the sandbox, python and PyYAML for skill-creator's scripts, bubblewrap and socat for the
# sandbox guard (Claude Code's Bash sandbox).
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      git python3 python-is-python3 python3-yaml bubblewrap socat ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*

ENV LANG=C.UTF-8 \
    DISABLE_AUTOUPDATER=1 \
    CLAUDE_CONFIG_DIR=/home/node/.claude \
    PATH=/home/node/.local/bin:$PATH

USER node
RUN curl -fsSL https://claude.ai/install.sh | bash -s "$CLAUDE_VERSION"

# skill-creator, installed without login. Any claude command rewrites .claude.json with a
# machine id and a user id, so the seed (onboarding done, folders trusted) is copied back last.
COPY --chown=node:node docker/claude.json /tmp/claude.json
RUN mkdir -p "$CLAUDE_CONFIG_DIR" \
 && claude plugin marketplace add anthropics/claude-plugins-official \
 && claude plugin install skill-creator@claude-plugins-official \
 && cp /tmp/claude.json "$CLAUDE_CONFIG_DIR/.claude.json" \
 && rm /tmp/claude.json

# The dojo, with its Linux dependencies. .dojo/ and sandbox/ are mount points, empty here.
COPY --chown=node:node dojo /workspace/dojo
RUN cd /workspace/dojo \
 && npm ci --no-audit --no-fund \
 && mkdir -p /workspace/dojo/.dojo /workspace/sandbox

COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/dojo-entrypoint
WORKDIR /workspace
ENTRYPOINT ["dojo-entrypoint"]
CMD ["sleep", "infinity"]
