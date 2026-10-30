---
name: ref-plan
description: Plan a backlog ticket as an SDD change folder (proposal, spec-delta, tasks) under .sdd/changes/. Use when asked to plan a ticket, e.g. "/ref-plan T1".
model: opus
---

# Plan a ticket

Input: a ticket id such as `T1`. The ticket is `backlog/<ID>.md`. Plan only: write no code.

## Steps

1. Read the ticket. Set `<id>` to the lowercase id (`t1`) and `<slug>` to a 2–4 word kebab-case
   summary. If a `.sdd/changes/<id>-*/` folder already exists, update it instead of adding one:
   keep every `[DECIDED]` line as written and make `spec-delta.md` and `tasks.md` follow it.
2. Explore before writing: the source files the ticket touches, their tests, and the helpers they
   already use (validation, error format, shared constants). Open every file you will cite.
3. Read every `.sdd/specs/*/spec.md`. These are conventions settled by earlier tickets: follow
   them, and cite the spec file you follow (`.sdd/specs/<domain>/spec.md`) in the proposal.
   Then dispatch the `ref-blindspot` agent with the ticket path and the files and identifiers
   (fields, functions, routes, constants) your change will touch. Wait for its report.
4. Write `proposal.md`, `spec-delta.md` and `tasks.md` in `.sdd/changes/<id>-<slug>/` (formats
   below).
5. Commit the folder: `git add .sdd && git commit -m "plan(<id>): <slug>"`.
6. Reply with the folder path and the `[OPEN]` questions, if any.

## proposal.md

- `# <ID> — <title>`, then `## Why` (2–3 lines) and `## What changes` (bullets naming files).
- `## Conventions followed`: the `.sdd/specs/` files you rely on, or "None yet."
- `## Needs your call`: one item per line, each starting with a marker.
  - `- [OPEN] <question>?` when two acceptance criteria collide on the same request, or one
    criterion reads two ways that give different responses, and no ticket line, code line or
    `.sdd/specs/` scenario does exactly this. A reason that rests on an analogy ("same as",
    "consistent with") settles nothing.
  - `- [DECIDED] <choice> — <reason>` for everything else (messages, tie-breaks, structure),
    citing the `path:line` or ticket line; open it and check it says what you claim.
  - A blindspot finding marked `covered by a test? no` becomes an `[OPEN]` item when the change
    would break that consumer (it reads or calls what the change removes or alters) and the
    ticket does not say what to do about it. Cite its `path:line` and symbol and ask the author:
    migrate it in this change, or keep the old behaviour alongside the new one during a
    transition? Leave that consumer's tasks out until the author answers. Any other finding (a
    doc mention, a consumer the ticket already covers) becomes a `[DECIDED]` item or a task;
    findings covered by a test become tasks that update that test.
  - Nothing to ask: one line, `- [DECIDED] Nothing open: <why the ticket is unambiguous>`.

## spec-delta.md

- `# <ID> — spec delta`, then a line `Domain: <domain>`: a kebab-case name for the area of
  behaviour. Reuse the name of an existing `.sdd/specs/<domain>/` when the ticket extends it.
- At least two scenarios, each under `### Scenario: <title>` with unique titles. Cover the happy
  path, then one scenario per rule, bound and error case of the acceptance criteria.
- Under each scenario, `- WHEN …` and `- THEN …` lines (`- AND …` allowed) with concrete values:
  inputs, status codes, error codes, ordering.

## tasks.md

- `# <ID> — tasks`, then at least three small, ordered checkboxes, one line each:
  ```
  - [ ] Create `src/lib/x.ts` with the parser and its test in `tests/x.test.ts`. `npx vitest run tests/x.test.ts`
  ```
- Every task ends with its validation command in backticks, as the last thing on the line.
- No task may defer to an `[OPEN]` item: a task follows a `[DECIDED]` line or the ticket.
- Real paths only: cite files you opened, or a file the task itself creates ("Create
  `src/…/x.ts`"). Never guess a path.
- Each scenario of the spec delta gets a test, in the same task as the code it covers or before it.
- The last task runs the full suite: `` `npm test` ``.
