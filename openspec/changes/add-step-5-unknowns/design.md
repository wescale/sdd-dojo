# Design

## Context

Steps 1–4 set the pattern this step reuses: a step file read by `tools/content.ts`, a gate on
`gates/lib/`, a rubric read by `dojo-gate`, `evals/steps/NN.ts`, a test note in `feedback/`.
Stars come from `starsFor` (⭐ PASS, ⭐⭐ judge `quality`, ⭐⭐⭐ `quality` + `touch`).

Already there for step 5: `backlog/T2.md` (rename `currentVersion` → `version`, add
`lastDeployedAt`, « petit nettoyage, faible risque »), the landmine
`scripts/release-notes.ts` (reads `currentVersion`, no test), `solutions/agents/ref-blindspot.md`,
the step 5 override of `ref-plan` (dispatches `ref-blindspot`, turns uncovered breakages into
`[OPEN]`), `states/step-5` (T2 planned, two `[OPEN]` items, the first on `release-notes`), the
rescue note `solutions/notes/step-5.md`, and the checker's step 5 checks (`t2:*`,
`t2:open-release-notes`). The participant's `<p>-plan` from step 1 already passes gate 01's
checks on T1; nothing in it is tied to T1 unless they hardcoded it.

The design doc planned 5a/5b (plan T2 → reveal screen → build the blindspot agent → replan,
gate on the agent and the `[OPEN]`). The author chose (2026-11-06) a simpler shape: ⭐ is the 5a
run, the reveal is the ⭐⭐ Améliorer text, and 5b is judged.

## Goals / Non-Goals

**Goals:**
- A step whose ⭐ costs one command, so everyone reaches the reveal; ⭐⭐/⭐⭐⭐ each need one
  thing the Brief never names.
- No new gate logic: gate 05 is gate 01 on T2.

**Non-Goals:**
- No freeze, no replay, no new screen type, no change to the band mod.
- No implementation of T2, no acceptance suite for it.
- The retro bonus and the removal of the boss material (`add-bonus-retro`).

## Decisions

### D1. Brief texts (French, for the author's review)

Frontmatter: `step: 5`, `title: Unknowns`, `belt: 🟤`, `minutes: 20`, `ticket: T2`,
`skill: plan`, no `freeze`.

Objectif: « Ton usine tourne : sers-t'en sur un nouveau ticket. {ticket} se présente comme un
« petit nettoyage, faible risque ». Lance ton `{prefix}-plan` dessus, tel quel, et relis ce qu'il
te propose. Pour aller plus loin après l'étape : *A field guide to Claude Fable: finding your
unknowns*, https://claude.com/resources/articles/a-field-guide-to-claude-fable-finding-your-unknowns »

Contrat (gate 05, step 1's lines on T2):
- `.claude/skills/{prefix}-plan/SKILL.md` a un frontmatter avec `name: {prefix}-plan` et une `description`
- un seul dossier `.sdd/changes/t2-<slug>/` avec `proposal.md`, `spec-delta.md` et `tasks.md`
- `proposal.md` : une section `## Needs your call`, chaque point marqué `[OPEN]` ou `[DECIDED]`
- `spec-delta.md` : une ligne `Domain: <domaine>`, au moins 2 `### Scenario:` uniques avec WHEN et THEN
- `tasks.md` : au moins 3 `- [ ]`, chacune finie par une commande entre backticks
- chaque fichier cité dans `tasks.md` existe, ou une tâche précédente le crée

Prompt (used after ⭐, for the Améliorer texts; the band copies it like any prompt):
« Utilise skill-creator pour améliorer mon skill "{prefix}-plan". Ne le lance pas : je le
lancerai moi-même dans une session neuve.
<Mes ajouts : remplace cette ligne par le texte ⭐⭐ (après ton premier ✅)> »

À faire:
① Terminal 2, dans `sandbox/` : une session `claude` neuve.
② `/{prefix}-plan {ticket}` : ton skill tel quel, rien à construire.
③ Relis `.sdd/changes/t2-…/proposal.md` : qu'est-ce que ce changement pourrait casser ?
④ Reviens ici : ✅ Vérifier. Après ⭐, ⭐ Améliorer : améliore `{prefix}-plan` avec le prompt
   (📋), supprime `.sdd/changes/t2-…/`, session neuve, refais ②, revalide.
⑤ Choisis « J'ai terminé ».

Bandeau Déroulement opens « Tu exécutes `{prefix}-plan` sur {ticket}, tel quel : rien à construire. » and ends with the article's title and URL (author, 2026-11-06).
(dojo-conductor asks for a sentence naming the skill the step builds; here the step works on an
existing one, so the sentence says that.) Brief: goal « Rien à construire pour ⭐ : ton
`{prefix}-plan` planifie {ticket}. » and the contract lines, shortened.

Indices (toward ⭐, never the landmine):
1. « Les ✗ sont les mêmes vérifications qu'à l'étape 1, sur {ticket} : lis chaque message. »
2. « Un seul dossier `.sdd/changes/t2-<slug>/`, id en minuscules : supprime les autres. »
3. « Si ton skill ne connaît que T1, fais-lui lire `backlog/<id>.md` pour l'id qu'on lui donne,
   et nommer le dossier `<id en minuscules>-<slug>`. »

Améliorer ⭐⭐ (the reveal): « {ticket} a l'air sans risque, et `npm test` restera vert. Pourtant
`scripts/release-notes.ts` lit `currentVersion` dans `GET /services`, et aucun test ne le
couvre : après le renommage, les notes de version afficheraient `undefined`, en silence. Ton plan
l'a-t-il vu ? Pour ⭐⭐, ton `{prefix}-plan` confie à un subagent neuf, avant d'écrire, une seule
question : « qu'est-ce qui surprendrait quelqu'un qui implémente ce changement ? ». Chaque
surprise que le ticket ne tranche pas devient une question `[OPEN]` pour son auteur. »

Améliorer ⭐⭐⭐: « Un angle mort sans preuve n'est qu'un doute. Pour ⭐⭐⭐, ton subagent prouve
chaque surprise : `chemin:ligne`, le symbole, ce qui casse, et si un test le couvre (oui/non). »

After the author's first play (2026-11-06): the ⭐⭐ text names the landmine an *unknown
unknown*, the plan « lance un subagent qui chasse les unknown unknowns » (no « confie »: the judge
echoed it as « Fais confier par ton skill »), and it ends with the article's title and URL. The
URL is on the band, on a line of its own: the band wraps at the terminal's width, so a terminal
wider than ~95 columns keeps it whole and clickable; a narrower one cuts it.

### D2. One plan gate for T1 and T2

`gates/01.ts`' body moves to `gates/lib/plan-gate.ts` as `planGate(ctx, ticket)`; gate 01 calls
it with `T1`, gate 05 with `T2`. Messages already take the ticket (`lance /<p>-plan T1`).
Alternative: copy gate 01 into 05. Rejected: two copies of the same contract drift.

### D3. No freeze

T2 is planned, never implemented, so there is nothing to commit or reset: the participant
deletes `t2-…/` and replans, as at step 1. A freeze would also need a ticket other than the
step's (`dojo: archive T1` for a T2 step), which `freezeSubject` does not support.

### D4. Rubric 05

`## Qualité`, both with quotes: (1) `<p>-plan` dispatches a subagent before writing the proposal
to look beyond the ticket (Agent tool or a named `.claude/agents/<p>-*.md`; the judge already
reads the agents the skill dispatches); (2) T2's `proposal.md` has an `[OPEN]` item naming
`release-notes` that asks the author. `## Touche perso`: the quoted instruction that each finding
carries a file and line and whether a test covers it; no session rule, Améliorer and reference
lines count (as at steps 3–4).

### D5. 🔍 from a gate fact

`gateFacts` (today: review passes at a review step) also reads, for the T2 plan step, whether an
`[OPEN]` item of T2's `proposal.md` mentions `release-notes` (the shared `needsYourCall` parser).
`recordGate` keeps it on the step record on PASS; the predicate `landmine` awards 🔍 at once.
`achievements.json` gets 🔍, and 🥋's description loses « boss compris ».

### D6. Evals: run-only level, one golden round

`evals/steps/05.ts`: `base: { rescued: 4 }` (its `ev-plan` is step 1's reference plan, no blind
spot), `install: true` (without `node_modules`, Opus plans an `npm ci` task: step 1's finding),
`levels: ["contract", "improve", "pasted"]`, `runOnly: ["contract"]`,
`expect: { contract: [1], improve: [2], pasted: [3] }`. Broken copies of `states/step-5`, one
per gate check: skill without description, a second `t2-` folder, `tasks.md` removed, no
`## Needs your call`, no `Domain:` line, one scenario left, a task without its command, an
invented path. Allowed copy: the `release-notes` item turned `[DECIDED]`.

Harness (`evals/run.ts`, `lib.ts`): `StepEvals.levels` and `runOnly`; a run-only level skips
the build and reports `built with: run-only`. `installDrafts` remembers which skills the base had
and lets a draft replace the step's own skill only then (steps 1–4 unchanged), and moves
`skill-draft/agents/*.md` into `.claude/agents/`. The build prompt adds: « an agent file goes to
skill-draft/agents/<name>.md ».

Run once: `--only broken`, then `--only participants` (three Opus runs). Fix and re-run only red
levels, one more round at most, else report to the author.

### D7. Roadmap text

Design doc: §5.5 belts end at 🟤, 🔍's condition is D5, ⚡ Speedrun goes, 🥋 is every checked
step; §7's step 5 row and the ★ row (bonus: a retro skill, unchecked, built in
`add-bonus-retro`); §8.2's 5a/5b rows become one row (gate 05 = plan checks on T2, judge:
subagent + `[OPEN]` on `release-notes`, evidence) and the ★ row goes. `openspec/config.yaml`'s
roadmap: `add-step-5-unknowns → add-bonus-retro → add-facilitator-kit`.

## Risks / Trade-offs

- [⭐ is almost free] → intended: the step's lesson is the reveal; ⭐⭐ needs the subagent.
- [The first plan already catches the landmine] → 🔍 at once; still ⭐ until the plan uses a
  subagent (Q1), as the design wanted (« garde la question pour le prochain piège »).
- [The participant replans without deleting `t2-…`] → `change` fails with « Garde-n'en qu'un
  seul », and hint 2 says it.
- [A step 1 `<p>-plan` hardcoded to T1] → `change` fails, hint 3 fixes it.
- [The band still shows « ★ le boss » on the setup screen] → step 0 is behind every participant
  who reaches step 5; `add-bonus-retro` rewrites it.
