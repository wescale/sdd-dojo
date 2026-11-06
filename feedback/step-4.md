# Step 4 (Archive) on the dojo band: test note for the author

Play step 4 as a participant would, on the band. As at step 3, the dojo first commits the
sandbox (📌 `dojo: review T1`), and 🔄 Rejouer T1 brings it back: the change folder returns to
`.sdd/changes/`, the archive and the spec go, the whole factory stays (`dp-plan` edits included).
The ladder: the Brief earns ⭐ (folder moved to a dated folder, committed, clean tree; the Brief
never says « spec »), the living spec `.sdd/specs/<domain>/spec.md` ⭐⭐, a `dp-plan` that reads
`.sdd/specs/` ⭐⭐⭐. `notes.md` is never required. Write what you notice under **Feedback** at the
end; I iterate from there.

Every step 4 panel, each tab, with its buttons and height, is in `dojo/.dojo/panels-step-4.txt`
(regenerate with `npm run dojo -- screens --content . --step 4` from `dojo/`).

## How to start

No template change: your journey goes on. From `dojo/`, start `claude`, then either:

- **Continue:** play step 3 to a PASS (or keep yours), then ➡️ Étape suivante.
- **Rescue step 3:** 🛟 Sauve-moi, ✅ Oui, then ➡️ Étape suivante.

To start over instead: `npm run reset -- --yes`, set up (prefix `dp`), rescue steps 1 to 3.

An archive run is short (no code, no tests): expect under a minute per `/dp-archive T1`.

**Which `dp-plan` you have matters for ⭐⭐⭐.** If you rescued step 1, your `dp-plan` is the
reference plan, which already reads `.sdd/specs/*/spec.md`: you get ⭐⭐⭐ as soon as your archive
writes the spec (accepted, design D5/D7). With your own `dp-plan`, you must ask for it.

## What to try, and what to expect

| # | Try | Expect |
|---|---|---|
| 1 | ➡️ Étape suivante after step 3 | Frame « ÉTAPE 4/4 · ARCHIVE · dp-archive ». Déroulement: « 📌 Étape 4/4 : d'abord, je fige ta revue T1 », « Je commite ton sandbox tel quel, revue comprise : c'est la base de l'archive… », the commands (`git add -A`, `git commit --allow-empty -m "dojo: review T1"`), and what the commit holds. `[ ✅ Vas-y ]`. Nothing committed yet |
| 2 | ✅ Vas-y | The brief, with « 📌 Revue commitée (abc1234) : à toi de jouer. ». `git log -1 --format='%s %an'` in `sandbox/` says `dojo: review T1 dp`. Déroulement opens with « Tu construis `dp-archive` : … ». Tab 2: goal and 5 contract lines; none says spec or domain |
| 3 | Terminal 2: paste the seed prompt **alone**, answer skill-creator; restart claude, `/dp-archive T1`; ✅ Vérifier | FAIL, typically ✗ `archived` (no date: « … n'a pas de date : le nom attendu est <AAAA-MM-JJ>-t1-list-environment-deploys ») or ✗ `committed`, with the tip. Under it: « Skill corrigé ? Clique 🔄 Rejouer T1 : le changement revient dans .sdd/changes/, l'archive repart, ton usine reste… » |
| 4 | 🔄 Rejouer T1, then ✅ Vas-y | The replay panel: « je remets ton sandbox à la revue », « Le changement revient dans .sdd/changes/, ce que l'archive a écrit disparaît ; ton usine (tous tes skills) reste », the commands, the commits that leave. Then « 🔄 T1 est revenu à la revue : session neuve, puis /dp-archive T1 ». In `sandbox/`: `.sdd/changes/t1-…/` is back, no `.sdd/archive/` nor `.sdd/specs/`, `.claude/skills/` unchanged |
| 5 | Add the Brief (tab 2) to your skill, word for word. Rejouer, restart claude, `/dp-archive T1`, ✅ | PASS ⭐ (`skill`, `left`, `archived`, `committed`, `clean`), 🔵 CEINTURE BLEUE, the ⭐⭐ text under it. **⭐⭐ is possible here** if skill-creator folds the delta into a spec on its own (Opus knows OpenSpec): accepted (D5). ⭐⭐⭐ would be the rescued-plan shortcut only |
| 6 | ⭐ Améliorer | The ⭐⭐ text (the knowledge leaves with the folder; fold the scenarios into `.sdd/specs/<domain>/spec.md`, domain from `Domain:`, and commit it), then the ⭐⭐⭐ text (`dp-plan` reads `.sdd/specs/` before planning) |
| 7 | Add the ⭐⭐ text. Rejouer, rerun, ✅ | PASS ⭐⭐: the judge quotes the merge instruction and lists the scenario titles it found in the committed spec. A spec file written by hand, with a skill that never names `.sdd/specs/`, must **not** count |
| 8 | With your own `dp-plan`: ask skill-creator to make it read `.sdd/specs/` before planning (in a `dp-plan` session). No need to rerun the archive if the spec is there; ✅ | PASS ⭐⭐⭐ with « ✨ Ta touche : « … » » quoting the `dp-plan` line. A line taken from the Améliorer text counts |
| 9 | 🔄 Rejouer T1 after editing `dp-plan` | `dp-plan` keeps your edit (`.claude/` is ignored by git) |
| 10 | In `sandbox/`, before archiving, delete `.sdd/changes/t1-…/notes.md` and commit; run the archive; ✅ | Same result: nothing in step 4 needs `notes.md` |
| 11 | 🤔 Indice three times | Hint 1: compare the contract with the seed. Hint 2: how a run unfolds (find the folder, optionally check `tasks.md`, `git mv` to the dated folder, commit, clean tree). Hint 3: the near-literal text with `git mv … $(date +%F)-<id>-<slug>`. None mentions specs, the domain or `dp-plan` |
| 12 | Start over (or from step 3 passed), 🛟 Sauve-moi on step 4, ✅ Oui | 🛟 ⭐ with `dp-archive` installed, the folder archived (dated 2026-10-30, the reference's date) and the spec. The reference note: move/date/commit, then the living spec, then the plan reading it. No 🔄 Rejouer T1 after a rescue |
| 13 | `/clear`, then `/dojo` | The band redraws on the same screen |

## Known limits (by design, for this change)

- Steps 5–6 do not exist yet: passing step 4 ends the journey.
- Gate 04 never checks the spec: ⭐⭐ and ⭐⭐⭐ are the judge's (rubric 04), on mechanical
  questions (a quote, the list of titles found, a quoted `dp-plan` line).
- The date must be a real `AAAA-MM-JJ`, not today's: a participant may play across midnight.
- The slug is checked against the T1 folder at `dojo: review T1`. Without a freeze (no base
  folder known), any slug passes.
- The reference checker still runs step 2's `notes` check on the archived folder (the reference
  writes `notes.md`); the gate and rubric never do.
- 🔄 Rejouer drops the commits made after `dojo: review T1` (`git reset --hard`); the panel says
  how many, and which untracked files go. A folder the reset brings back (the `.sdd/changes/`
  an archive emptied) is no longer listed as deleted (fixed here for all steps).
- I added « et la commite avec l'archive » to the ⭐⭐ text of D1: rubric Q2 needs the spec
  committed, and the text did not say so.

## Eval report

`npm run evals -- --step 4 --only broken`, then
`npm run evals -- --step 4 --only participants --levels seed,contract,improve,pasted`, Opus,
one round (no judge 3×, no variant, own not run). Base: step 3 rescued, frozen as
`dojo: review T1`, with every `.sdd/specs` line stripped from `ev-plan`. Expected: seed FAIL,
contract ⭐ or ⭐⭐, improve ⭐⭐, pasted ⭐⭐⭐; broken 7/7 FAIL on the named check, 1/1 allowed copy
(no `notes.md`) PASS.

| Round | seed (FAIL) | contract (⭐/⭐⭐) | improve (⭐⭐) | pasted (⭐⭐⭐) | broken (7 + 1) | Result |
|---|---|---|---|---|---|---|
| 1 | ✓ FAIL `archived` | ✓ PASS ⭐ | ✓ PASS ⭐⭐ | ✓ PASS ⭐⭐⭐ | ✓ 7/7 + 1/1 | green |

Reports: `4-2026-11-04T18-52-54-853Z.json` (broken), `4-2026-11-04T18-53-26-948Z.json` (participants; CLI 2.1.318, every build through skill-creator, 73–177 s each). The contract level did not guess the spec (quality no). The pasted level's touch quotes the redrafted `ev-plan` (« 3. Read the living specs: every `.sdd/specs/<domain>/spec.md` (written by `ev-archive` … »), so the harness installed it. No second round needed.

## Feedback

**Sign-off (2026-11-06):** the author played step 4 on the band and declared it done (« Step 4
is done, I sign it off »), with no change requested: add-step-4-archive task 6.4 is checked.
