---
name: ref-implement
description: Implement a planned SDD change from .sdd/changes/ task by task, ticking boxes, recording deviations in notes.md and committing locally. Use when asked to implement a planned ticket, e.g. "/ref-implement T1".
model: opus
---

# Implement a planned ticket

Input: a ticket id such as `T1`. The plan is the folder `.sdd/changes/<id>-*/` (lowercase id).

## 1. Check that the plan is ready

- No folder, or more than one: stop and say so.
- Read `## Needs your call` in `proposal.md`. If any item still carries the `[OPEN]` marker
  (`- [OPEN] …`), **stop here**: change no file, list each open question, and ask the author to
  rewrite it as `[DECIDED] <answer>` before running this skill again.

## 2. Read the plan

Read `proposal.md` (the `[DECIDED]` items are binding), `spec-delta.md` and `tasks.md`. If
some boxes are already ticked, a previous run stopped midway: continue from the first unticked
task.

## 3. Run the tasks in order

For each unticked task:

1. Do what it says, in the files it names. Write the test with the code it covers.
2. Run its validation command (the backticked command at the end of the line).
3. If it fails, fix the code and run it again. After three failed attempts, stop and report the
   task, the command and its output.
4. Once it passes, tick the box in `tasks.md`: `- [ ]` → `- [x]`.

When a task cannot be done as written (wrong path, a better approach, a missing step), do the
right thing and record it as a deviation. Never tick a box whose command did not pass.

## 4. Check that every scenario has a test

List the `### Scenario:` titles of `spec-delta.md`. For each one, find the test in `tests/` that
exercises its WHEN and asserts its THEN. Write the missing tests, run `npm test`, and record the
scenarios you had to cover as a deviation.

## 5. Write notes.md

```
# <ID> — implementation notes

## Deviations
- Task <n>: <what changed compared with tasks.md or spec-delta.md> — <why>
(or "None: the code follows tasks.md and spec-delta.md.")

## Follow-ups
- <anything noticed but out of scope>, or "None."
```

## 6. Commit

1. Run `npm test`. It must be green; if not, fix and rerun before going on.
2. `git add -A && git commit -m "feat(<id>): <slug>"`.
3. `git status --short` must print nothing.

Reply with the commit hash, the number of tasks done and the deviations.
