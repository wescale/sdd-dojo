# Review round 2: findings to fix (handoff)

Second review of `add-reference-factory` (2026-10-21). Nothing was fixed yet. Plan: apply every
fix below in one pass, then rebuild `dojo/solutions/states/step-1 … step-6` from scratch with Opus
(`npm run solutions:build` in `dojo/`), run `npm run solutions:check`, `openspec validate
add-reference-factory --strict`, commit, archive. Delete this file before archiving.

Counterexamples were run with `cd dojo && npx tsx solutions/tools/check-states.ts --step <n>
--states <temp copy>`; each item below names the corruption that wrongly passes (or the valid
input that wrongly fails), so it can be turned into a `lib.test.ts` regression test.

## Checker (`dojo/solutions/tools/`)

- [CRIT] lib.ts:81: a task box not matching `- [ ]`/`- [x]` is dropped, not failed. `- [-] Run the full suite. \`npm test\`` or `+ [ ] …` in step-2 → `✓ t1:ticked`. Fix: any list line (`[-*+]` or `\d+.`) holding `[<one char>]` is a task; only `x`/`X` is ticked.
- [CRIT] lib.ts:93,109,112: invented paths pass when unbackticked (`src/lib/phantom.ts`), `./`-prefixed (`./src/routes/ghost.ts`), with an unlisted extension (`.mts`), or with `:1,2` / `#L3` line refs. Fix: strip leading `./`, strip `[:#]L?\d+([,-]\d+)*$`, add `mts|cts|jsx`, also scan non-backticked text for `\b(?:src|tests|scripts)/\S+\.\w+`.
- [CRIT] lib.ts:96-97,118 + check-states.ts:285-301: creating-verb heuristic is fooled by `new` anywhere + "run by command" ("Extend \`tests/ghost.test.ts\` with the new cases. \`npx vitest run tests/ghost.test.ts\`"), "Write a regression test covering \`src/routes/ghost.ts\`", "Do not create …", "Add a new check in …". A ticked "Create \`src/lib/never-written.ts\`" passes in step 2 although the file is absent. Valid plan wrongly fails: "Create \`src/lib/x.ts\` … Test it in \`tests/x.test.ts\`" with \`npm test\` as command. Fix: drop `new`/`write` from the verbs, use the window only for `create|scaffold|add a new file`, and require created paths to exist once the task is ticked.
- [IMPT] check-states.ts:336-349: loop-end accepts any 3-pass review, so an archived change whose pass 3 has a `[CRIT]` passes (step 6, T3). A `[CRIT]` next to all-OK verdicts is not flagged. Fix: for archived changes (steps 4–6) require a clean last pass; fail a pass with a `[CRIT]` and no `KO`.
- [IMPT] lib.ts:163-169: numbered findings (`1. [CRIT] …`) are ignored; with a "No findings." line the pass counts as clean. Fix: accept `\d+\.` as a bullet in both regexes.
- [IMPT] lib.ts:42-44: a question written as a paragraph, or as an indented bullet without a marker, is neither item nor unmarked: `no-open` passes and the build never pauses. Fix: every non-empty line of the section must be a marked item or an indented continuation of one.
- [IMPT] lib.ts:75: `git add -A`, `node -e 0`, `npm --version` count as validation commands; `CI=1 npm test`, `cd x && npm test`, `rg …` are rejected. Fix: strip leading `VAR=val` and `cd … &&`, then accept only `npm (test|run \S+)`, `npx (vitest|tsc|eslint|tsx)`, `node --test`, `vitest`, `tsc`, `make \S+`; reject `git` except `git diff --exit-code`.
- [IMPT] check-states.ts:157-188: manifest passes when step 3 installs `skills/ref-implement` under `.claude/skills/ref-review`, when step 5 drops the override `ref-plan` (spec scenario "Step 5 rescue" unchecked), and when step 1 installs `ref-blindspot` + the override (spoils step 5). Fix: require `installedName(to) === basename(from, ".md")` === source frontmatter `name`; require step 5's two entries; steps 1–4 must resolve `ref-plan` to `skills/ref-plan`.
- [IMPT] check-states.ts:367-373: spec merge matches titles only; replacing every WHEN/THEN line with `- WHEN placeholder` passes. Fix: compare each block's `- WHEN/THEN/AND` lines with the delta's (trimmed). Current states match exactly.
- [IMPT] lib.ts:179-195: valid verdicts wrongly fail: a table with a Notes column after the verdict, `KO (missing test)`, `✅ OK`, `- **A**: OK`, ``- `A` — OK``. Fix: in a table take the first cell matching `^\W*(OK|KO)\b`; in lists strip `*`/backticks around the title.
- [MINOR] check-states.ts:231-235: `npm test` with every test `it.skip` passes (`30 passed | 27 skipped`). Fix: fail on `skipped|todo`, or when `package.json` `test` differs from the template.
- [MINOR] check-states.ts:29,427-432: steps 4/5 may change anything under `.sdd/` (step 5 rewriting `.sdd/specs/deploys/spec.md` passes). Fix: step 5 only `.sdd/changes/t2-*`; step 4 only the T1 move and the domain spec.
- [MINOR] check-states.ts:130-135: "Dispatch the agent named reviewer (subagent_type: reviewer)" passes and dangles after rename. Fix: also match `subagent_type:\s*"?([\w-]+)` and `(agent|skill|subagent)\s+(named\s+)?([\w-]+)`.
- [MINOR] check-states.ts:37-38: step-1 hint check is a word list; "grep the whole repository, scripts and docs included, for every field you rename" passes. Fix: add `whole repo(sitory)?|repo-wide|scripts? and docs|every (place|file) that`, and check that the step-1 plan's lines are a subset of the override's.
- [MINOR] check-states.ts:33-43: boundaries `[\w-]` let `pre-release-notes` through; whole-word lets `limits` through while the spec scenario says "no match". Fix: `(?<![A-Za-z0-9])…(?![A-Za-z0-9])`, and say "as whole words" in the reference-factory spec scenario.
- [MINOR] lib.ts:198: `citesFile` accepts any `a/b.c` (`ratio 1.5/2.0`) and never checks existence. Fix: pass the sandbox and require the path to exist.

## Skills and agents (`dojo/solutions/`)

- [IMPT] skills/ref-plan/SKILL.md:29-35 and overrides/step-5/skills/ref-plan/SKILL.md:31-37: the `[OPEN]` rule contradicts itself ("visible behaviour → OPEN" vs "planned default → DECIDED, citing what settles it"), so the model invents a citation. states/step-1 T1 proposal.md:18 decides 404-before-400 "the same order `POST /deploys` uses", but `src/routes/deploys.ts:13-24` checks the body (400) before the service (404). Replace the two bullets with: "`- [OPEN] <question>?` when two acceptance criteria collide on the same request, or one criterion reads two ways that give different responses, and no ticket line, code line or `.sdd/specs/` scenario does exactly this. A reason that rests on an analogy ('same as', 'consistent with') settles nothing. `- [DECIDED] <choice> — <reason>` for everything else (messages, tie-breaks, structure), citing the `path:line` or ticket line; open it and check it says what you claim." Expected rebuild: T1 has an `[OPEN]` on the 404/400 order (answered during the build); messages/ties stay DECIDED; T2 keeps the release-notes `[OPEN]` (and `/services/:id` likely becomes DECIDED); T3 still asks about date-only `to`.
- [MINOR] skills/ref-review/SKILL.md:18-33: add "Paste the reviewer's table and findings verbatim; never drop, merge or relabel a finding."
- [MINOR] skills/ref-auto/SKILL.md:36-38: "If `review.md` already has 3 passes and the last is not clean (a finding or a KO), stop and show them; do not re-enter the loop."
- [MINOR] agents/ref-reviewer.md:11-12 vs :22: Bash is limited to git log/diff/show + npm test, but the command pipes into `head`. Use `git log --reverse --format=%h -- <folder>` and "take the first line". Optional (step-3 clean pass was justified: mutation tests showed both "catch-all" tests do fail on the relevant mutants): ":30-32 `OK` only if … and a test would fail if that code were removed or changed, not one a fallback handler or default also satisfies."
- [MINOR] agents/ref-blindspot.md:12,17: assumes the `rg` CLI; say "the Grep tool, or `rg` if installed".

## Build script and docs

- [IMPT] tools/build-states.ts:103-111: the pause starts only on `[OPEN]` items, though `waitForDecisions` (:121) also waits on unmarked bullets. Fix: pause when `items` has OPEN or `call.unmarked.length` (plus the paragraph rule above).
- [MINOR] tools/build-states.ts:152-162: `--from n` squashes history into one commit, so the reviewer's base commit gives an empty diff. Fix: in `prepare()`, for `s = 1..from-1`: rsync `states/step-s`, `install(s)`, `commitAll(\`state at the end of step ${s}\`)`.
- [MINOR] tools/build-states.ts:194,207-208: the step-6 rerun replaces `final`, so turns/cost count only the last session (README:114 "$1.32" understates). Sum across runs.
- [MINOR] notes/step-3.md:10 is stale: the reviewer also reads the ticket, `proposal.md` and `.sdd/specs/`. notes/step-1.md:14 omits "printed output" (« ou sortie affichée »).
- [MINOR] Snapshot: T3's recorded answer "date-only `to` = midnight UTC" (step-6 archived proposal.md:19) loses the 15th in the ticket's own example (« entre le 1er et le 15 mars »). In the rebuild answer "end of that day (inclusive)", or record why midnight.

## Known issues: agreed fixes

1. `[DECIDED]` answers never reach the plan → re-plan. ref-plan:13-14 (both versions): "If the folder exists, update it: keep every `[DECIDED]` line as written and make `spec-delta.md` and `tasks.md` follow it. No task may defer to an `[OPEN]`." ref-auto:27-28: "Skip it only if a box of `tasks.md` is ticked." build-states.ts:194: rerun for step 1 too. Keep ref-implement's deviation record as fallback. Expected rebuild: T3 tasks.md has no "as the [OPEN] decides", the date-only `to` scenario comes from the plan, no "Task 3 / spec-delta.md" deviation.
2. ref-implement:20-21: "If some boxes are already ticked, a previous run stopped midway: continue from the first unticked task." Same in notes/step-2.md:16-17.
3. ref-implement:14 and ref-auto:29-30: "If any item still carries the `[OPEN]` marker (`- [OPEN] …`)".
4. `--only` overwrites `states/step-n`: write the `--only` snapshot to `$TMPDIR/sdd-dojo-build/confirm/step-<n>/` and print a `diff -r` command; add `--write` to overwrite on purpose. Update README:82.
5. Template fails `tsc`: add `"moduleDetection": "force"` to `dojo/sandbox-template/tsconfig.json` (verified: tsc clean, 29/29 tests, landmine file untouched). Update the "template unchanged" line in proposal.md Impact. Expected rebuild: no `scripts/` diff in step 2, no related deviation.
6. Cited paths checked after implementation: give `checkPlan` a base tree (template for T1, `states/step-4` for T2, previous state for T3) for non-created paths, and require created paths to exist once ticked.
7. notes/step-3.md « outils en lecture seule »: « Il n'a que des outils de lecture, plus Bash, que sa consigne limite à `git log/diff/show` et `npm test` : il juge, il ne corrige pas. » Same wording in design.md D4:81.
8. Bare `res.json` read as a path: lib.ts:93, change the folder group of the file alternative from `*` to `+` (a path needs a `/`).
