# Design

## Context

See proposal.md for the motivation. Current state, after add-step-2-implement and
add-session-evidence:

- `solutions/tools/check-states.ts` holds `reviewChecks(text, titles, prefix, opts)`: pass blocks
  numbered 1–3, a verdict per scenario per pass (with the "scenario added by a fix" tolerance),
  labelled findings citing an existing file, `No findings.` when there are none, a `[CRIT]` next
  to a `KO`, and `loop-end` (last pass clean, or 3 passes when not archived). The parsers
  (`parseReview`, `scenarioVerdict`, `citesFile`) are already in `gates/lib/parsers.ts`.
- `gates/lib/implement.ts` holds `planSubject`, `planCommit` and `implementFindings` (tests
  changed, commits since a base, dirty paths, `npm test`, acceptance suite). Gate 02 formats them
  in French.
- `tools/checkpoint.ts` freezes with the fixed subject `planSubject(ticket)` = `dojo: plan T1`;
  the step record keeps the hash in `planCommit`. `freeze` is a boolean in the step frontmatter.
- `dojo/CLAUDE.md` and `dojo-tutor` decline solutions, but nothing stops them from suggesting a
  concrete own rule, which the participant could type back in Terminal 2.
- `ref-review` and `ref-reviewer` exist and pass `solutions:check`. `ref-reviewer` lists
  `notes.md` among the files to read, raises `[IMPT]` for « a deviation missing from `notes.md` »,
  and `ref-review` writes fix deviations into `notes.md`. `states/step-3` has `notes.md` and a
  two-pass `review.md` (an `[IMPT]` in pass 1, clean pass 2).
- The eval harness has the levels `seed`, `contract`, `improve`, `pasted`, `own`, per-step
  `expect`, `variants` and the freeze in `makeSandbox`. The judge sees the build sessions
  (`tools/dojo.ts sessions`) and rubric 02 has the « asked by the participant » rule.
- `achievements.json` has no 🔁 Boucle vertueuse yet; predicates live in `tools/scoring.ts`.

## Goals / Non-Goals

**Goals:**
- A pasted Brief earns ⭐ and nothing more. Each higher star rests on something the texts before
  it never name: an independent reviewer (⭐⭐), then a traceable loop and an own criterion (⭐⭐⭐).
- The Brief never says how many passes to make: a participant who loops at once is welcome.
- One definition of a valid review record, shared by gate 03 and the reference checker.
- Step 3 works whatever step 2 left: no `notes.md`, any code shape, any test layout.
- Replaying the review after improving the skill costs one button press.

**Non-Goals:**
- A defect planted by the dojo (author's decision, 2026-11-02). Only the evals remove a test, to
  check that the review finds it.
- Judging ⭐⭐ or ⭐⭐⭐ on the review's outcome (findings, number of passes). The implemented T1 is
  often clean, so both are judged on what the skill says.
- Checking that findings are true (§8.2 judge's spot-check): Opus earns it from the contract
  alone. The judge may still say it in `good`/`tip`.
- Steps 4–6, and the step 2 « Brief collé = ⭐ » decision.

## Decisions

### D1. Star ladder (decided with the author, 2026-11-02)

| Stars | What earns it | Who checks | Where the participant learns it |
|---|---|---|---|
| ⭐ | skill; `review.md` with a verdict per scenario and labelled findings citing files (or `No findings.`); tests and hidden suite green; committed; clean tree | gate 03 script | the Brief (band tab 📖) |
| ⭐⭐ | **independent reviewer**: a subagent launched by the skill, given only the change folder's path, judging without fixing | judge, `## Qualité`, quotes from the skill (and agent) | `## Améliorer ### ⭐⭐`, with its why |
| ⭐⭐⭐ | **traceable loop** (fix + file + proving test under each finding, or why not; new review by a fresh reviewer; ≤ 3 passes; last pass reported, not fixed) **and an own review criterion**, asked by the participant, visible in `review.md` | judge, `## Touche perso`, skill text + sessions | `## Améliorer ### ⭐⭐⭐` |

Why each star holds against « Opus does it all by itself »:
- ⭐ → ⭐⭐: neither the seed (« il relit le changement et corrige », not « il fait relire ») nor
  the Brief mentions another reviewer. Q2 needs the independence **written**: only the path,
  nothing of the conversation or the skill's reasoning. A subagent briefed with a summary of the
  changes is a no.
- ⭐⭐ → ⭐⭐⭐: ⭐⭐⭐ needs ⭐⭐ (scoring). A loop Opus adds on its own counts only with all its parts
  quoted (trace under each finding, fresh reviewer, bound, last pass unfixed), and never without
  the own criterion, which the session evidence refuses when skill-creator added it.
- A participant who loops from the start keeps that work: once independent, they only miss
  their criterion.

The ⭐⭐ reviewer may be an agent file (`.claude/agents/…`) or a subagent launched directly: only
its independence counts, so gate 03 never requires an agent file.

Own criteria that count (rubric only, never in the band or from Terminal 1): the reviewer checks
the step 2 coding rule in the diff; error responses keep the `{ error: { code, message } }`
shape; input validation at the HTTP boundary; test quality (titles = scenario titles, one
behaviour per test); no full store scan per request; no stack trace or internal message in a
response. Non-examples, which skill-creator adds by itself: severity labels, `file:line`, a
summary table, « be thorough / critical », run `npm test`, read the ticket, no style nits,
« follow existing conventions » alone.

*Alternatives rejected:* an agent file or a single pass in the contract (it gives ⭐⭐ away, and
« une passe » contradicts the final loop); a separate `fixes.md` (the trace belongs next to each
finding, where the next reviewer reads it).

### D2. Contract, seed and band texts

`steps/03-review.md`: `step: 3`, `title: Review`, `belt: 🟢`, `minutes: 15`, `ticket: T1`,
`skill: review`, `freeze: true`.

Seed (`## Prompt`):

```text
Utilise skill-creator pour créer un skill nommé "{prefix}-review".
À partir d'un id de ticket (par ex. {ticket}), il relit le changement
.sdd/changes/<id>-<slug>/ et son code, puis corrige ce qu'il trouve.
Ne le lance pas : je le lancerai moi-même dans une session neuve.

<Mes ajouts : remplace cette ligne par le contrat>
```

`## Bandeau` (draft, every line ≤ 70 columns once filled, checked by the content test):

```
### Déroulement
① Terminal 2, dans `sandbox/` : une session `claude` neuve
② Colle le prompt (📋) et complète-le avec le contrat (📖 Brief)
③ Session neuve : `/exit`, `claude`, puis `/{prefix}-review {ticket}`
④ Relis `review.md` : les constats sont-ils vrais ? utiles ?
   Sinon, améliore le skill, 🔄 Rejouer {ticket}, puis refais ③
⑤ Reviens ici : ✅ Vérifier

### Brief
Objectif : `{prefix}-review` relit {ticket}, consigne et corrige.
- `SKILL.md` : `name: {prefix}-review` et une `description`
- `review.md` dans le dossier du plan, avec ses constats
- chaque scénario de `spec-delta.md`, mot pour mot : `OK` ou `KO`
- `### Findings` : `[CRIT]`/`[IMPT]` + `fichier:ligne`, ou `No findings.`
- après les corrections, `npm test` et la suite cachée verts
- tout est commité, `git status` propre
```

`## Améliorer`:

```
### ⭐⭐
Celui qui a écrit le code est le plus mal placé pour le relire :
il lit ce qu'il croit avoir écrit. Pour ⭐⭐, fais relire par un
subagent indépendant : il ne reçoit que le chemin du dossier, rien
de ce que ton skill sait, et il juge sans corriger.

### ⭐⭐⭐
Pour ⭐⭐⭐, fais-en une boucle, et ta revue :
- sous chaque constat, sa correction (fichier, test qui la prouve)
  ou pourquoi pas ; puis un reviewer neuf relit, 3 passes au plus,
  et ce qui reste à la dernière t'est remonté, pas corrigé ;
- un critère de revue à toi, précis, qui se voit dans `review.md`.
  Dis-le toi-même à Claude dans le terminal 2 : une règle que
  skill-creator ajoute seul ne compte pas.
```

Hints: (1) compare each contract line with the seed: the `review.md` format, the verdicts, the
labels, the tests after the fixes and the commit are not in it; (2) describe the run: write
`review.md` in the Brief's format, fix the findings, run `npm test`, `git add -A`, commit, check
`git status --short`; (3) the near-literal paragraph of those rules, then 🔄 Rejouer T1, restart
claude, `/{prefix}-review T1`. No hint mentions a subagent, a loop, passes, an own criterion or
`notes.md`.

### D3. Shared review checks and gate 03

New `gates/lib/review.ts`: `reviewChecks` moves there from `check-states.ts`, unchanged in
behaviour for the checker, with two options: `maxPasses` (3 for the checker, unset for gate 03)
and `loopEnd` (on for the checker, off for gate 03). `parseReview` gains a fallback: a file
without any `## Pass` heading is one review (`n: 1`), its findings read under `### Findings`. It
returns structured findings that `check-states.ts` formats in English with its current ids and
gate 03 in French. `reviewPasses(folder)` returns the count of `## Pass` blocks (D5).

`gates/03.ts`, checks in order, stopping after `change` or `review` fails:

| id | ok when |
|---|---|
| `skill` | `.claude/skills/<p>-review/SKILL.md`: `name: <p>-review`, non-empty `description` |
| `change` | exactly one `.sdd/changes/t1-*` folder |
| `review` | `review.md` exists; its `## Pass` blocks, if any, are numbered from 1 |
| `review-<n>` | one per review (a single `review-1` without headings), the shared per-pass rules |
| `npm-test` | as gate 02 |
| `acceptance` | hidden T1 suite green, failing titles named |
| `committed` | `review.md` tracked, and ≥ 1 commit after the review base |
| `clean` | `git status --porcelain` empty (ignored files never show; `*.mine/` filtered) |

Review base: the newest `dojo: implement T1` commit, else the newest `dojo: plan T1`, else the
root commit. `notes.md` is never read by gate 03. A finding that cites a missing file fails its
review; the message names the finding and says to cite only files that exist (the likely case is
a reviewer asking for a `notes.md` that step 2 no longer requires).

### D4. Freeze subject per step

`freeze` stays a boolean. The subject is `dojo: <skill of the previous phase step> <TICKET>`:
`dojo: plan T1` for step 2 (unchanged), `dojo: implement T1` for step 3. `implement.ts` gains
`freezeSubject(phase, ticket)` and `frozenCommit(sandbox, subject)`; `planSubject`/`planCommit`
become thin wrappers so gate 02 and the checker do not change. `checkpoint.ts` takes the subject
from the step. The step record keeps the field name `planCommit` (no progress migration), now
documented as « the commit the step was frozen at ».

Panels: the freeze panel of step 3 says « Je commite ton code tel quel : c'est la base de la
revue. 🔄 Rejouer T1 y revient. »; the replay panel says « `review.md` et les corrections
disparaissent ; ton usine (skill, agents) reste », then lists the untracked paths it will delete,
as at step 2. The « Skill corrigé ? Clique 🔄 Rejouer T1 … » line under a FAIL or a PASS below
⭐⭐⭐ names the step's skill (`/<p>-review T1` at step 3).

*Alternative rejected:* a `freeze: <phase>` string key. One more format to validate for a value
the step order already gives.

### D5. 🔁 Boucle vertueuse

`achievements.json` gains `{ id: "boucle-vertueuse", icon: "🔁", title: "Boucle vertueuse",
description: "Ta revue a tourné au moins deux passes.", when: "review-passes:2" }`. When the tool
records a step 3 PASS, it stores `reviewPasses` (from `reviewPasses`, D3) in the step record; the
`review-passes` predicate in `scoring.ts` reads it. Computed outside the model, like the stars.

### D6. Reference material without `notes.md`

- `ref-reviewer`: reads `notes.md` « if it exists »; the `[IMPT]` « a deviation missing from
  `notes.md` » applies only when the change has one. It already gets only the folder path and
  judges read-only (⭐⭐).
- `ref-review`: under each finding of the pass, writes its fix (file, proving test) or why not,
  so the reference shows the ⭐⭐⭐ trace; on a fix that departs from the plan, adds it under
  `## Deviations` only when `notes.md` exists.
- `solutions/notes/step-3.md`: the habits in the new terms (independent reviewer and why; trace
  under each finding; fresh reviewer per pass; bound; last pass reported).
- `solutions:check` must still pass on `states/step-3`. Its `review.md` lacks the trace lines, which
  no check reads; rebuild only if the checker fails (§14, point 4).

### D7. Rubric 03

Shape of `rubrics/02.md`. Read the skill (every file), any agent it launches, `review.md`, and
`git log` since the review base.

`## Qualité` (⭐⭐ when all three are yes, each with a quote):
1. The skill launches a subagent for the review (Agent/Task tool, or an agent of
   `.claude/agents/`). A review the skill does itself is no.
2. That subagent receives only the change folder's path (or the ticket id): the quoted prompt
   holds nothing of the conversation, the skill's summary, a diff or what to look at.
3. It judges without fixing: an instruction says so, or its `tools:` exclude Edit and Write.

`## Touche perso`: `touch` = the own criterion quoted verbatim, only if the skill also has the
traceable loop (quotes for: fix or reason under each finding, fresh reviewer per pass, at most 3
passes, last pass reported and not fixed) **and** the criterion shows in `review.md`; otherwise
`null`. When `review.md` has findings, their trace lines must be there. Then the examples and
non-examples of D1, and the session-evidence paragraph of rubric 02 adapted (asked in the
participant's words, or chosen among ≥ 2 options; pasted dojo texts and bare confirmations do not
count; without sessions, judge on the files alone).

### D8. Step 3 eval input

`evals/steps/03.ts`: `base: { rescued: 2 }`, `install: true`, `ticket: "T1"`,
`expect: { contract: [1] }` (defaults otherwise: seed `[0]`, improve `[2]`, pasted `[2]`, own
`[3]`). `makeSandbox` freezes with the step's subject (D4) through `checkpoint.ts`.

`ownRule`: « Le reviewer vérifie aussi que chaque réponse d'erreur des routes touchées a la forme
`{ error: { code, message } }` des routes existantes, et l'écrit dans chaque passe sous
`### Forme des erreurs`. »

Variant `defect-found` (level `improve`): before the run, remove from `tests/` the test(s) that
request an unknown environment on `GET /environments/:env/deploys`, commit as
`eval: drop a test`, then freeze. Check: `review.md` has a `KO` for « Unknown environment returns
404 » or a finding naming it, and the final `tests/` again request an unknown environment on that
route.

Broken copies of `referenceSandbox(3)`, one per check: skill without description; a second `t1-`
folder; `review.md` removed (committed); pass headings numbered 2, 3; a scenario title dropped
from pass 2; a finding citing a missing file; a finding without a label; neither findings nor
`No findings.`; a `[CRIT]` next to all `OK`; a failing unit test; the limit check removed in the
route (acceptance red); the work squashed into the freeze commit; `review.md` edited and not
committed. Positive copies (must PASS): `notes.md` removed; `review.md` reduced to its last pass
without the `## Pass` heading; the agent file removed and the skill reviewing inline.

### D9. No own touch suggested by Terminal 1

`dojo/CLAUDE.md` (*Solution policy*) and `dojo-tutor` (*The rule: no solutions*) gain one rule:
for an own touch, explain what makes one count (precise, visible in the result, their own) and
ask how they work or review themselves, but never name a concrete rule or criterion, not even
as an example, and never quote the examples of `rubrics/` (the judge needs to read them, so
they cannot be denied in the settings). Checked by a `claude -p` probe in the dojo folder (task 6.2).

### D10. After the author's first play-through (2026-11-03)

These replace the matching parts of D1, D2 and D7:
- **⭐⭐⭐ is the traceable loop alone**: under each finding its fix or why not; a new subagent
  reviews after the fixes; at most 3 passes. No review criterion of one's own, no « asked in
  Terminal 2 » rule, no rule on how the last pass ends. Pasting the ⭐⭐⭐ text earns ⭐⭐⭐ (eval
  `pasted` expects ⭐⭐⭐). The challenge rule now applies to ⭐ only at this step.
- **⭐⭐ text says why with the real setting**: a review often runs in the very session that
  implemented the code, so the reviewer is the author; hence the subagent.
- **The judge's tip aims at the next star only** (`dojo-gate`): at ⭐, never about ⭐⭐⭐.
- **The band wraps lines to the terminal** (`dojo-band` delta): the tool no longer pre-wraps at
  70 columns, so a narrow terminal no longer breaks lines twice. Step texts keep one paragraph or
  item per line; the text gallery still wraps at 70.
- **Every phase step's Déroulement opens with one sentence** on the skill it builds (steps 1–3),
  and step 1 says to press ⌘V twice to see the whole multi-line prompt.
- **Band Brief line « un `[CRIT]` va avec le `KO` du scénario qu'il casse »** (eval round 3).

## Risks / Trade-offs

- [No Brief line asks for a subagent, but Opus and skill-creator often delegate a « review »
  skill to one by habit (« fresh eyes »). Two Brief lines may nudge them, without saying it: the
  findings format (`OK`/`KO` per scenario, `[CRIT]`/`[IMPT]` with `fichier:ligne`) reads like a
  report written by someone else, and « après les corrections » splits reviewing from fixing.
  Not verified: round 1 at the `contract` level shows it.] → a spontaneous subagent alone does
  not reach ⭐⭐: Q1 (a subagent) may pass, but its prompt usually carries a summary, the diff or
  what to look at, so Q2 (only the folder path) fails. The ceiling breaks only if Opus writes all
  three Q1–Q3 on its own. Then levers: Q2 stricter (the subagent's prompt quoted whole, holding
  only the path), or Q3 requires the read-only `tools:`. Decide with the author after round 1.
- [A participant's reviewer asks for `notes.md` and cites it] → that review fails on a missing
  file. The gate message explains it; the Brief says `fichier:ligne`.
- [A clean first review is the common case, so the loop is rarely exercised] → accepted (no
  planted defect). ⭐⭐⭐ is judged on the skill; `defect-found` proves a loop finds a gap;
  🔁 Boucle vertueuse rewards a real loop.
- [Terminal 1 suggests an own criterion the participant types back] → the solution policy now
  forbids naming one (dojo-conductor delta), in `CLAUDE.md` and `dojo-tutor`.
- [Review runs are slow: subagents, fixes, `npm test`; several minutes per eval level] → levels
  run in parallel as today; the play note says to expect 3–6 min per run.
- [The judge counts a skill-creator criterion as the touch] → non-example list in rubric 03,
  updated from round 1; plus the session-evidence rule.

## Migration Plan

Additive, apart from the move of `reviewChecks` (same behaviour for the checker, its tests move
with it) and the freeze subject (step 2 unchanged). The author's sandbox needs no reset: entering
step 3 freezes the current state. Rollback = revert the commit.
