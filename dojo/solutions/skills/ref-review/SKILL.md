---
name: ref-review
description: Review an implemented SDD change in a loop - a fresh ref-reviewer subagent judges each spec scenario, findings are fixed and committed, up to 3 passes. Use when asked to review a ticket, e.g. "/ref-review T1".
model: opus
---

# Review loop

Input: a ticket id such as `T1`. The change is the folder `.sdd/changes/<id>-*/` (lowercase id).

## Loop (at most 3 passes in total)

1. Set `<n>` to the number of `## Pass` blocks already in `review.md`, plus one. If `<n>` is 4,
   go to "Stop".
2. **Review in a fresh context.** Dispatch the `ref-reviewer` agent with only this prompt:
   `Review the change in .sdd/changes/<folder>/.` Do not pass it your own notes, diffs or
   opinions: it must judge from the files on disk, like a colleague who did not write the code.
3. **Record the pass.** Append to `review.md` (create it with `# <ID> — review` if needed):

   ```
   ## Pass <n>

   | Scenario | Verdict |
   |---|---|
   | <scenario title, verbatim from spec-delta.md> | OK |

   ### Findings
   - [CRIT] <path>:<line> — <problem> — <what the spec expects>
   - [IMPT] <path>:<line> — <problem>
   ```

   Paste the reviewer's table and findings verbatim; never drop, merge or relabel a finding.
   Every scenario title of `spec-delta.md` appears once, with `OK` or `KO`. Without findings,
   write `No findings.` under `### Findings`.
4. **Clean pass** (every verdict `OK`, no finding): commit `review.md` with
   `git add -A && git commit -m "review(<id>): pass <n> clean"` and stop. The change is reviewed.
   **Pass 3 not clean:** go to "Stop" now. Do not fix: a fix no reviewer checks is not reviewed.
5. **Fix.** Fix every `[CRIT]` and `[IMPT]` finding and every `KO` scenario. Add or fix the
   test that proves each fix. Under each finding of pass `<n>` in `review.md`, add one indented
   line, so the next reviewer can check it:

   ```
   - [IMPT] <path>:<line> — <problem>
     - Fix: <file changed> — proved by <test file> « <test title> »
   ```

   or `  - Not fixed: <why>` when you leave it. If a fix departs from `tasks.md` or
   `spec-delta.md` and the change has a `notes.md`, add it under `## Deviations` there. Run
   `npm test` until green.
6. Commit: `git add -A && git commit -m "fix(<id>): review pass <n>"`. Go back to 1 with a
   **new** `ref-reviewer`: never reuse the previous one.

## Stop

Pass 3 still has findings or a `KO`: do not fix them and do not start a fourth pass. Commit
`review.md` (`git add -A && git commit -m "review(<id>): pass 3, findings remain"`), then report
the findings of pass 3 to the user and ask how to proceed.

Reply with the number of passes, the verdicts of the last pass and the commits made.
