---
name: ref-auto
description: Run the whole SDD factory on one ticket - plan, implement, review loop, archive - each phase starting from the files on disk. Stops when the plan leaves an [OPEN] question. Use when asked to take a ticket end to end, e.g. "/ref-auto T3".
model: opus
---

# Ticket end to end

Input: a ticket id such as `T3`. Below, `<id>` is the lowercase id and `<folder>` the change
folder `.sdd/changes/<id>-*/` once it exists.

Each phase starts from the files on disk, not from a previous phase's conversation. For the
implement and archive phases, dispatch a **general-purpose subagent** with exactly this prompt:

> Read `.claude/skills/ref-<phase>/SKILL.md` and follow it for `<ID>`. Reply with a short summary.

The plan and the review loop run in this conversation instead, because both dispatch subagents of
their own (`ref-plan` may call a helper agent, `ref-review` calls `ref-reviewer`) and a subagent
cannot dispatch subagents. The plan comes first, so this conversation is still empty when it runs.

After each phase, check the files yourself before going on: if they are not as expected, stop
and report.

## Phases

1. **Plan** (`ref-plan`). Run it in this conversation: read `.claude/skills/ref-plan/SKILL.md`
   and follow it for `<ID>`, including any agent it tells you to dispatch. On a rerun it updates
   the folder so the plan follows the answers. Skip it only if a box of `tasks.md` is ticked.
   Check: `proposal.md`, `spec-delta.md` and `tasks.md` exist.
2. **Gate.** Read `## Needs your call` in `<folder>/proposal.md`. If any item still carries the
   `[OPEN]` marker (`- [OPEN] …`), **stop before implementing**: show each question and ask the
   author to rewrite it as `[DECIDED] <answer>`, then to run `/ref-auto <ID>` again.
3. **Implement** (`ref-implement`). Skip it if every box of `tasks.md` is ticked.
   Check: every box ticked, `notes.md` exists, `npm test` green, `git status --short` empty.
4. **Review loop.** Run it in this conversation: read `.claude/skills/ref-review/SKILL.md` and
   follow it for `<ID>`. It dispatches a fresh `ref-reviewer` subagent for every pass (a subagent
   cannot dispatch subagents of its own). Skip it if `review.md` ends with a clean pass. If
   `review.md` already has 3 passes and the last is not clean (a finding or a KO), stop and show
   them; do not re-enter the loop.
   Check: `review.md` exists. If its last pass still has findings after 3 passes, stop and show
   them.
5. **Archive** (`ref-archive`).
   Check: no `.sdd/changes/<id>-*` remains, `.sdd/archive/<date>-<id>-*/` exists.

Reply with one line per phase (done, skipped or stopped) and the final commit hash.
