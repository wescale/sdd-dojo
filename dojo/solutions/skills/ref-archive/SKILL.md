---
name: ref-archive
description: Archive a finished SDD change - merge its spec-delta scenarios into .sdd/specs/<domain>/spec.md and move the folder to .sdd/archive/<date>-<id>-<slug>/. Use when asked to archive a ticket, e.g. "/ref-archive T1".
model: opus
---

# Archive a finished change

Input: a ticket id such as `T1`. The change is the folder `.sdd/changes/<id>-<slug>/`
(lowercase id).

## 1. Refuse an unfinished change

- No folder, or more than one: stop and say so.
- If `tasks.md` has an unticked box (`- [ ]`), **stop**: move nothing, and list the unticked
  tasks.

## 2. Merge the spec

1. Read `Domain: <domain>` and every `### Scenario: <title>` block of `spec-delta.md`.
2. Open `.sdd/specs/<domain>/spec.md`. If it does not exist, create it:

   ```
   # <domain>

   Behaviour of the <domain> area, built from archived changes.

   ## Scenarios
   ```

3. For each scenario of the delta: if the spec already has a `### Scenario:` with the same
   title, replace that block; otherwise append it at the end. Copy the WHEN/THEN lines verbatim
   and add one line `Source: <ID>` under the heading.
4. Keep the other scenarios of the spec untouched. Titles stay unique.

## 3. Move the folder

```
mkdir -p .sdd/archive
git mv .sdd/changes/<id>-<slug> .sdd/archive/$(date +%F)-<id>-<slug>
```

Nothing for this ticket may remain in `.sdd/changes/`.

## 4. Commit

`git add -A .sdd && git commit -m "archive(<id>): <slug>"`, then check that `git status --short`
prints nothing.

Reply with the spec file, the scenarios added or replaced, and the archive path.
