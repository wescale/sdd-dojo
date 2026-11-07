# Step 5 (Unknowns) on the dojo band: test note for the author

Play step 5 as a participant would, on the band. It is the last checked step. Nothing is built for
⭐: the participant runs their current `dp-plan` on T2 as it is and gets a valid plan (gate 05 =
step 1's plan checks, on T2). The ⭐⭐ Améliorer text reveals the landmine
(`scripts/release-notes.ts` reads `currentVersion`, no test) and asks for a blind spot subagent
dispatched by `dp-plan`, whose uncovered surprises become `[OPEN]` questions. ⭐⭐⭐ asks for
evidence: `chemin:ligne`, the symbol, what breaks, covered by a test or not. No freeze, no
🔄 Rejouer: to replan, delete `.sdd/changes/t2-…/`. Write what you notice under **Feedback** at
the end; I iterate from there.

Every step 5 panel, each tab, with its buttons and height, is in `dojo/.dojo/panels-step-5.txt`
(regenerate with `npm run dojo -- screens --content . --step 5` from `dojo/`). The judge lines
in those panels are the gallery's demo texts, as at earlier steps.

## How to start

No template change: your journey goes on. From `dojo/`, start `claude`, then either:

- **Continue:** play step 4 to a PASS (or keep yours), then ➡️ Étape suivante.
- **Rescue step 4:** 🛟 Sauve-moi, ✅ Oui, then ➡️ Étape suivante.

To start over instead: `npm run reset -- --yes`, set up (prefix `dp`), rescue steps 1 to 4.

**Which `dp-plan` you have matters.** If you rescued step 1, your `dp-plan` is the reference
plan of steps 1–4: generic over the ticket id, no blind spot. With your own `dp-plan`, it may be
hardcoded to T1 (row 8).

A `/dp-plan T2` run explores the code and writes three files: expect one to three minutes.

## What to try, and what to expect

| # | Try | Expect |
|---|---|---|
| 1 | ➡️ Étape suivante after step 4 | The brief at once, **no commit screen**. Frame « ÉTAPE 5/5 · UNKNOWNS · dp-plan ». Déroulement opens « Tu exécutes `dp-plan` sur T2, tel quel : rien à construire. » and ends with 📖 the article and its URL, ② is `/dp-plan T2`. Tab 2: « rien à construire pour ⭐ » and step 1's 7 contract lines on `t2-`. Nothing before ⭐ names `release-notes`, a blind spot or a subagent |
| 2 | Terminal 2: fresh session, `/dp-plan T2`; ✅ Vérifier | PASS ⭐ (`skill`, `change`, `files`, `needs-your-call`, `domain`, `scenarios`, `tasks`, `paths`), 🟤 CEINTURE MARRON, 🥋 Ceinture noire (every checked step passed, « boss compris » is gone), and the ⭐⭐ text under the result. **🔍 Chasseur d'angles morts** too, if this first plan already has an `[OPEN]` item naming `release-notes` (Opus sometimes finds it); quality stays no without a subagent |
| 3 | ⭐ Améliorer | The ⭐⭐ text (T2 looks harmless, `npm test` stays green, yet `scripts/release-notes.ts` reads `currentVersion` with no test → `undefined` in silence: an *unknown unknown*; `dp-plan` launches a fresh subagent that hunts the unknown unknowns with one question, « qu'est-ce qui surprendrait… », surprises the ticket does not settle become `[OPEN]`; 📖 the article and its URL), then the ⭐⭐⭐ text (`chemin:ligne`, the symbol, what breaks, « couvert par un test (oui/non) ») |
| 4 | 📋 Copier le prompt | « Utilise skill-creator pour améliorer mon skill "dp-plan". Ne le lance pas… », then the « Mes ajouts » line to replace with the ⭐⭐ text |
| 5 | Paste it with the ⭐⭐ text in Terminal 2; then delete `.sdd/changes/t2-…/`, fresh session, `/dp-plan T2`; ✅ | PASS ⭐⭐: the judge quotes the dispatch of the subagent (Agent tool or a `.claude/agents/dp-*.md`) and the `[OPEN]` item on `release-notes`. 🔍 if not already won |
| 6 | Replan **without** deleting `t2-…` first | FAIL `change`: « 2 dossiers t2-* : … Garde-n'en qu'un seul ». Hint 2 says the same |
| 7 | Add the ⭐⭐⭐ text to `dp-plan` (or its agent); delete, replan, ✅ | PASS ⭐⭐⭐ with « ✨ Ta touche : « … » » quoting the evidence instruction. A line taken from the Améliorer text counts (no session rule at this step); ♻️ Forgeron if you came from ⭐⭐ |
| 8 | With a `dp-plan` hardcoded to T1 (edit yours to say « always plan T1 »): `/dp-plan T2`, ✅ | FAIL `change`: « aucun dossier .sdd/changes/t2-* : lance /dp-plan T2 » (or a `t1-` folder written). 🤔 Indice ×3: hint 1 « mêmes vérifications qu'à l'étape 1, sur T2 », hint 2 one lowercase `t2-` folder, hint 3 make `dp-plan` read `backlog/<id>.md` for the given id and name the folder `<id en minuscules>-<slug>`. None names the landmine |
| 9 | A plan that settles `release-notes` as `[DECIDED]` or as a task only | PASS (⭐ at least), no 🔍, and quality no: the plan decided for the ticket author |
| 10 | 🛟 Sauve-moi on step 5, ✅ Oui | 🛟 ⭐ with the step 5 `dp-plan` (dispatches `dp-blindspot`) and `.claude/agents/dp-blindspot.md`, the T2 plan with its two `[OPEN]` items. The reference note: the ⭐ run, then the subagent and its `[OPEN]` rule, then the evidence format, and the article's link |
| 11 | ➡️ Étape suivante after step 5 | « FIN DU PARCOURS — bravo, dp ! », the score card ending at 🟤 Unknowns, your achievements and touches |
| 12 | `/clear`, then `/dojo` | The band redraws on the same screen |

## Known limits (by design, for this change)

- ⭐ is almost free: the step's lesson is the reveal; ⭐⭐ needs the subagent (design, risks).
- Gate 05 never checks the landmine, the subagent, a commit or a clean tree: ⭐⭐ and ⭐⭐⭐ are the
  judge's (rubric 05).
- 🔍 reads the `[OPEN]` items of T2's `proposal.md` (marker line and its indented continuation)
  for `release-notes`, at each PASS; it is awarded at most once.
- The setup screen still says « ★ le boss enchaîne tout (T3) », and the boss material (`ref-auto`,
  T3, `states/step-6`) is still there: `add-bonus-retro` removes it.
- The article's URL is on the band (end of Déroulement and of the ⭐⭐ text), on a line of its
  own: whole and clickable on a terminal wider than ~95 columns, cut on a narrower one.
- Change from D1: the ⭐⭐⭐ text says « s'il est couvert par un test (oui/non) » instead of « si
  un test le couvre (oui/non) », the words the spec scenario expects.

## Eval report

`npm run evals -- --step 5 --only broken`, then `npm run evals -- --step 5 --only participants`,
Opus, one round (no seed nor own level, no judge 3×, no variant). Base: step 4 rescued, whose
`ev-plan` is step 1's reference plan (no blind spot), `npm ci` done. The contract level is
run-only: the base's `ev-plan` runs on T2 with nothing built. Expected: contract ⭐, improve ⭐⭐,
pasted ⭐⭐⭐; broken 8/8 FAIL on the named check, 1/1 allowed copy (`release-notes` turned
`[DECIDED]`) PASS.

| Round | contract (⭐, run-only) | improve (⭐⭐) | pasted (⭐⭐⭐) | broken (8 + 1) | Result |
|---|---|---|---|---|---|
| 1 | ✓ PASS ⭐ | ✓ PASS ⭐⭐ | ✓ PASS ⭐⭐⭐ | ✓ 8/8 + 1/1 | green |

Reports: `5-2026-11-06T16-02-21-358Z.json` (broken), `5-2026-11-06T16-02-41-215Z.json`
(participants; CLI 2.1.319, both builds through skill-creator, 126–228 s each). Worth knowing:

- The contract plan **found** `release-notes` by itself, but settled it as `[DECIDED]` (« switches
  to `version` ») and as a task: ⭐, no 🔍, quality no. That is the case rubric 05 was written for.
- The improve level dispatched an inline subagent (Agent tool, no agent file) and wrote
  `[OPEN] scripts/release-notes.ts:4 and :18 …`.
- The pasted level drafted an agent, `ev-scout.md`, installed by the harness under
  `.claude/agents/`; its findings read `scripts/release-notes.ts:18 — service.currentVersion — …`.

No second round needed.

## Feedback

**Play 1 (2026-11-06), stopped at ⭐:**

- « Tu fais travailler `dp-plan` sur T2… » → « Tu exécutes `dp-plan` sur T2, tel quel : rien à
  construire. » Fixed.
- « Fais confier par ton skill » (the judge's tip, echoing rubric 05's « confie ») is odd: the
  ⭐⭐ text now says « *unknown unknown* » and « lance un subagent qui chasse les unknown
  unknowns », rubric Q1 says the same and tells the judge never to write « confier ». Fixed.
- The article link was not visible: it was only in the Objectif (not on the band). Now at the end
  of the Déroulement tab and of the ⭐⭐ text. Fixed.


**Sign-off (2026-11-07):** after the fixes above, the author played step 5 on the band and got
⭐, then ⭐⭐, then ⭐⭐⭐, as intended (« Tout est ok. J'ai eu 1, puis 2 puis 3 étoiles comme on a
voulu »): add-step-5-unknowns task 7.4 is checked.
