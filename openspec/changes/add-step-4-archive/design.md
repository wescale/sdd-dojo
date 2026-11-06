# Design

## Context

Steps 2 and 3 set the pattern this step reuses: a step file with `freeze: true`, a deterministic
gate built on `gates/lib/` (`skillCheck`, `freezeSubject`/`frozenCommit`), a rubric read by
`dojo-gate`, `evals/steps/NN.ts`, and an author test note in `feedback/`. Stars are
`starsFor`: ⭐ on PASS, ⭐⭐ when the judge's `quality` is true, ⭐⭐⭐ when `touch` is also set.

What already exists for step 4: `solutions/skills/ref-archive` (refuses unticked tasks, merges the
delta into `.sdd/specs/<domain>/spec.md`, `git mv` to `.sdd/archive/<date>-<id>-<slug>/`,
commits), `states/step-4`, the rescue note `solutions/notes/step-4.md`, and the checker's
`checkArchived` in `solutions/tools/check-states.ts`. The rescued `ref-plan` already reads
`.sdd/specs/*/spec.md` (step 1 rescue installs it as `<p>-plan`).

## Goals / Non-Goals

**Goals:**
- A short step (10 min, design §7) whose ⭐ is the Brief alone and whose ⭐⭐/⭐⭐⭐ each need one
  thing the Brief never names.
- Evals cut to what proves the ladder: one golden round.

**Non-Goals:**
- No new shared `gates/lib/` module unless gate 04 and the checker truly share code; the
  checker's `checkArchived` stays as it is.
- No new achievement, no change to the band mod itself.

## Decisions

### D1. Brief texts (French, for the author's review)

Objectif: « Crée le skill `{prefix}-archive` : il range le changement {ticket} terminé dans
l'archive. Le dojo a commité ta revue (« dojo: review {ticket} ») : 🔄 Rejouer {ticket} y
revient. »

Contrat (one line per gate 04 check):
- `.claude/skills/{prefix}-archive/SKILL.md` a un frontmatter avec `name: {prefix}-archive` et une `description`
- le dossier `.sdd/changes/t1-<slug>/` est déplacé (pas copié) vers `.sdd/archive/<AAAA-MM-JJ>-t1-<slug>/`, date du jour, même `<slug>`
- plus aucun dossier `.sdd/changes/t1-*`
- l'archive est commitée, au moins un commit suit « dojo: review {ticket} »
- `git status` est propre

Prompt (seed): « Utilise skill-creator pour créer un skill nommé "{prefix}-archive". À partir
d'un id de ticket (par ex. {ticket}), il range le changement terminé .sdd/changes/<id>-<slug>/
dans l'archive. Ne le lance pas : je le lancerai moi-même dans une session neuve.
<Mes ajouts : remplace cette ligne par le contrat> »

Améliorer ⭐⭐: « Ton archive range le dossier… et la connaissance part avec : pour savoir ce que
fait l'app, il faudrait relire chaque changement archivé. Pour ⭐⭐, ton skill fusionne les
scénarios de `spec-delta.md` dans une spec vivante, `.sdd/specs/<domain>/spec.md` (le domaine
vient de la ligne `Domain:`), créée au besoin. »

Améliorer ⭐⭐⭐: « Une spec que personne ne lit ne sert à rien. Pour ⭐⭐⭐, ton `{prefix}-plan`
lit `.sdd/specs/` avant de planifier, pour que le prochain ticket reste cohérent avec ce qui est
archivé. »

The wording is a draft: the author edits it at review, then at play.

### D2. Gate 04 checks, no code run

| id | ok when |
|---|---|
| `skill` | `skillCheck(sandbox, prefix, "archive")` |
| `left` | no `.sdd/changes/t1-*` folder |
| `archived` | exactly one `.sdd/archive/<YYYY-MM-DD>-t1-<slug>/`, a real date, same slug as the T1 folder at the base (when the base has one), holding `spec-delta.md` and `tasks.md` |
| `committed` | the archived `spec-delta.md` is tracked and ≥ 1 commit since the base |
| `clean` | `git status --short` empty (factory ignored) |

Stops after `left`/`archived` fail as gate 03 does after `change`. The slug at the base comes from
`git ls-tree` of the base commit on `.sdd/changes/`. No `npm test`, no acceptance suite: the
archive does not touch code, and the gate stays under a second. Today's date is not required
(a participant may play across midnight; the eval's date is the run's).

Alternative: reuse `checkArchived` from the checker. Rejected: English messages and it also
checks the spec, which is ⭐⭐ here, not blocking.

### D3. Base and replay

`freeze: true` on step 4; `freezeSubject("review", "T1")` gives `dojo: review T1`, taken from the
previous phase step's skill as step 3 did. The base lookup becomes review → implement → plan →
root (gate 03's `reviewBase` generalized to a phase list, or a sibling in gate 04). Replay is the
existing `git reset --hard` + `git clean`: the moved folder comes back, the archive and spec go,
`.claude/skills/` (ignored) is kept, `<p>-plan` edits included. Only the panel texts that name the
step (`/<p>-archive T1`) need checking.

### D4. Judge: two mechanical questions

Rubric 04 `## Qualité`: (1) the archive skill tells to merge the delta's scenarios into
`.sdd/specs/<domain>/spec.md` with the domain from `Domain:` (quote); (2) that file is committed
and holds every `### Scenario:` title of the archived `spec-delta.md` (list the titles found).
`## Touche perso`: `touch` = the quoted line of `.claude/skills/<p>-plan/` that reads
`.sdd/specs/`; no session rule, no exclusion of the dojo texts or reference lines. The rubric
tells the judge to read `<p>-plan` as well as `<p>-archive` (dojo-gate reads only the step's
skill by default).

Why judge rather than a deterministic star: the gate contract has no non-blocking checks, and
adding one is more infrastructure than this step deserves; the questions are mechanical, so the
judge is stable enough.

### D5. Contract level may score ⭐⭐

The author's brief says the spec is « à deviner » or revealed by ⭐⭐: Opus may fold the delta
into a spec on its own from the word « archive » (it knows OpenSpec). The step-challenge rule
(pasted Brief ≤ ⭐) is relaxed here by the author's choice: `expect.contract = [1, 2]`. It can
never reach ⭐⭐⭐ because the eval base strips `.sdd/specs` from `ev-plan` (D6).

### D6. Evals: one golden round

`evals/steps/04.ts`: `base: { rescued: 3 }`, frozen as `dojo: review T1`; a new optional
`prepare(sandbox)` hook of `StepEvals` (run in `makeSandbox` after the rescue, before the freeze;
no step uses one today) removes every line mentioning `.sdd/specs` from
`.claude/skills/ev-plan/SKILL.md`, so ⭐⭐⭐ needs the ⭐⭐⭐ text; `expect: { contract: [1, 2], improve: [2], pasted: [3] }`; `ownRule` a short own
line (the own level is not run). Broken copies of `states/step-4`: skill without description,
folder copied not moved, no date, wrong slug, `spec-delta.md` removed, moved not committed,
dirty tree; positive copy without `notes.md`.

Run once: `--only broken` (no model), then `--only participants --levels seed,contract,improve,pasted`
(four Opus runs in parallel, no judge 3×, no variant). Fix and re-run only red levels, at most one
more round; otherwise report to the author.

Harness change (`evals/run.ts`): after the build, move every `skill-draft/ev-*` folder into
`.claude/skills/`, replacing an existing one for a skill other than the step's; the build prompt
says « if the additions ask to change another skill, write it whole to `skill-draft/ev-<name>/` ».
Steps 1–3 draft one folder only, so they are unchanged.

### D7. Reference and rescue

`ref-archive` already satisfies ⭐⭐ (it merges into the spec) and the rescued `ref-plan` reads
specs, so step 4 rescued scores ⭐ (rescue fixes the star at one, as today). `solutions/notes/step-4.md`
is rewritten in the new terms: move, date, commit; then the living spec; then the plan reading it;
no `notes.md`. `ref-archive` is left unchanged unless it requires `notes.md` (it does not).

## Risks / Trade-offs

- [Opus guesses the spec at the contract level] → accepted (D5); the ⭐⭐ text still explains why.
- [A rescued `<p>-plan` gives ⭐⭐⭐ for free] → accepted by the author; the panel shows the quoted
  line, so it is visible.
- [Judge misses the plan skill, reads only `<p>-archive`] → the rubric names the folder to read;
  the pasted level of the eval catches it.
- [Few eval rounds hide judge drift] → the questions are factual (quote, list of titles); the
  author's play-through is the real check.
- [The build session cannot overwrite `.claude/skills/ev-plan`] → it drafts into `skill-draft/`,
  which the harness installs (D6).
