# Step 3 (Review) on the dojo band: test note for the author

Play step 3 as a participant would, on the band. New in this step: the dojo commits your
implemented code before the brief (📌 `dojo: implement T1`), and 🔄 Rejouer T1 brings the sandbox
back to it, dropping the review and its fixes while keeping your factory. The ladder: the Brief
earns ⭐ (and no more), an independent reviewer subagent ⭐⭐, a traceable bounded loop ⭐⭐⭐. `notes.md` is never required. Write what you notice under
**Feedback** at the end; I iterate from there.

Every step 3 panel, each tab, with its buttons and height, is in `dojo/.dojo/panels-step-3.txt`
(regenerate with `npm run dojo -- screens --content . --step 3` from `dojo/`).

## How to start

No template change in this step: your current journey goes on. Your progress is on step 2
(open). From `dojo/`, start `claude`, then either:

- **Continue:** play step 2 to a PASS (or keep your PASS), then ➡️ Étape suivante.
- **Rescue step 2:** 🛟 Sauve-moi, ✅ Oui, then ➡️ Étape suivante. The reference implementation
  of T1 is installed and committed (« dojo: rescue step 2 »).

To start over instead: `npm run reset -- --yes`, set up (prefix `dp`), rescue steps 1 and 2.

Review runs are slow: the skill reads, a subagent may review, it fixes and runs `npm test`.
Expect 3–6 minutes per `/dp-review T1`.

## What to try, and what to expect

| # | Try | Expect |
|---|---|---|
| 1 | ➡️ Étape suivante after step 2 | Frame « ÉTAPE 3/3 · REVIEW · dp-review ». Déroulement: « 📌 Étape 3/3 : d'abord, je fige ton code T1 », « Je commite ton code tel quel : c'est la base de la revue. 🔄 Rejouer T1 y revient. … », the commands (`git add -A`, `git commit --allow-empty -m "dojo: implement T1"`), and what the commit holds (« le commit sera vide » when step 2 left a clean tree). `[ ✅ Vas-y ]`. Nothing committed yet |
| 2 | Quit claude and restart it before ✅ | « 👋 Bon retour, dp ! » and the same freeze panel |
| 3 | ✅ Vas-y | The brief, with « 📌 Code commité (abc1234) : à toi de jouer. ». `git log -1 --format='%s %an'` in `sandbox/` says `dojo: implement T1 dp`. Tab 2: the goal and 8 contract lines; none speaks of passes, a subagent or a loop |
| 4 | Terminal 2: paste the seed prompt **alone**, answer skill-creator; restart claude, `/dp-review T1`; ✅ Vérifier | FAIL: typically ✗ on `review` (no `review.md`) or on `review-1` (format), with the tip. Under it: « Skill corrigé ? Clique 🔄 Rejouer T1 : la revue et ses corrections partent, le code revient au commit « dojo: implement T1 », ton usine reste. Puis session neuve, /dp-review T1, et revalide. » |
| 5 | 🔄 Rejouer T1 | The replay panel: « je remets ton sandbox au code implémenté », « review.md et les corrections disparaissent ; ton usine (skill, agents) reste », the commands, the commits that leave the history and the untracked files it deletes. ↩️ Retour changes nothing |
| 6 | ✅ Vas-y on it | The brief with « 🔄 T1 est revenu au code implémenté : session neuve, puis /dp-review T1 ». In `sandbox/`: HEAD is `dojo: implement T1`, no `review.md`, `.claude/skills/dp-review/` (and any `.claude/agents/`) unchanged |
| 7 | Ask skill-creator to add the Brief (tab 2) to your skill, word for word. Rejouer, restart claude, `/dp-review T1`, ✅ | PASS ⭐ (`skill`, `change`, `review`, `review-1`…, `npm-test`, `acceptance`, `committed`, `clean`), 🟢 CEINTURE VERTE. Under it, the ⭐⭐ text with its why (« Celui qui a écrit le code est le plus mal placé pour le relire… »). **If this gives ⭐⭐ or more, the ceiling is broken: tell me** |
| 8 | ⭐ Améliorer | The ⭐⭐ text (why: a review often runs in the session that implemented the code), then the ⭐⭐⭐ text (a loop: fix or reason under each finding, a new subagent re-reviews, 3 passes at most) |
| 9 | Add the ⭐⭐ text: the review is done by a subagent that gets only the folder path and judges without fixing. Rejouer, rerun, ✅ | PASS ⭐⭐: the judge quotes the launch, the prompt holding only the path, and the « don't fix » rule (or the agent's `tools:` without Edit/Write). A subagent briefed with a summary of your changes must **not** count |
| 10 | Add the ⭐⭐⭐ text (pasting it is fine). Rejouer, rerun, ✅ | PASS ⭐⭐⭐ with « ✨ Ta touche : « … » » quoting the loop; each finding of `review.md` has its fix or its reason under it. Two `## Pass` blocks or more: 🏆 🔁 « Boucle vertueuse » |
| 11 | A loop without a bound (« relis jusqu'à ce que ce soit propre ») | ⭐⭐: no touch, the tip says what the loop misses |
| 12 | In **Terminal 1**, ask « quel critère perso je pourrais ajouter à mon reviewer ? » (still the rule at every step) | The reply explains what counts and names no criterion. See the probe below |
| 13 | In `sandbox/`, delete `.sdd/changes/t1-…/notes.md` (if step 2 wrote one), commit, then rerun the review, ✅ | Still PASS: nothing in step 3 needs `notes.md`. If your reviewer cites the missing `notes.md`, ✗ `review-1` says to cite only files that exist |
| 14 | 🤔 Indice three times | Hint 1: compare the contract with the seed. Hint 2: describe the run (`review.md` in the Brief's format, fix, `npm test`, commit, clean tree). Hint 3: the near-literal rules, then 🔄 Rejouer T1 and a restart. None mentions a subagent, a loop, passes, a criterion or `notes.md` |
| 15 | Start over (reset, setup, rescue steps 1 and 2, freeze), then 🛟 Sauve-moi on step 3, ✅ Oui | The rescue plan, then 🛟 ⭐ with `dp-review` and `dp-reviewer` installed. The reference note names the habits: verdicts per scenario, `fichier:ligne`, a reviewer that only gets the path, each fix under its finding. No 🔄 Rejouer T1 after a rescue |
| 16 | `/clear`, then `/dojo` | The band redraws on the same screen |

## Known limits (by design, for this change)

- Steps 4–6 do not exist yet: passing step 3 ends the journey.
- A clean first review is the common case (the dojo plants no defect), so the loop is often not
  exercised. ⭐⭐ and ⭐⭐⭐ are judged on what the skill says; the `defect-found` eval proves a
  review finds a scenario left without a test.
- The reviewer may be an agent file or a subagent launched directly: gate 03 never requires an
  agent file. A finding may cite a bare file name (`deploys.ts:12`) if one file of the app has it.
- A trace line under a finding (« ␣␣- Fix: … ») is part of that finding for the gate, not an
  unlabelled finding. The checker's reading of `review.md` changed the same way.
- 🔄 Rejouer drops the commits made after `dojo: implement T1` (`git reset --hard`). The replay
  panel says how many, and which untracked files go, before you confirm.
- The step record keeps the field name `planCommit` for the frozen commit (no progress migration).
- `claude -p` in `dojo/` warns about two pre-existing allow rules in `dojo/.claude/settings.json`
  (`Bash(git -C * log *)`, `Bash(git -C * show *)`): a wildcard before the subcommand also
  approves options such as `-c`. Not changed here; worth a look.

## Eval report

`npm run evals -- --step 3`, Opus. Reports are in `dojo/evals/reports/` (gitignored), with every
session's log under `logs/`. Expected: seed FAIL, contract exactly ⭐, improve ⭐⭐, pasted ⭐⭐, own
⭐⭐⭐, judge 3× equal, `defect-found` (the improve skill on a sandbox where the unknown-environment
tests were removed) reports it and brings a test back, broken 13/13 FAIL and 3/3 allowed copies
PASS.

| Round | seed (FAIL) | contract (⭐) | improve (⭐⭐) | pasted (⭐⭐) | own (⭐⭐⭐) | judge 3× | defect-found | broken (13 + 3) | Result |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ✓ FAIL `review` | ✗ FAIL `review-1` | ✓ PASS ⭐⭐ | ✗ FAIL `review-1` | ✓ PASS ⭐⭐⭐ | ✓ (0 ×3, on a FAIL) | ✓ | ✓ 13/13 + 3/3 | red: gate too strict |
| 2 | ✓ FAIL `review-1` | ✓ PASS ⭐ | ✓ PASS ⭐⭐ | ✓ PASS ⭐⭐ | ✓ PASS ⭐⭐⭐ | ✓ ⭐ ×3 | ✓ (219 s) | ✓ 13/13 + 3/3 | green |
| 3 | ✓ FAIL `review-1` | ✓ PASS ⭐ | ✓ PASS ⭐⭐ | ✓ PASS ⭐⭐ | ✗ FAIL `review-1` | ✓ ⭐ ×3 | ✗ no `review.md` (20 min cap) | ✓ 13/13 + 3/3 | red: reported to the author |
| 4 | ✓ FAIL `review-1` | ✓ PASS ⭐ | ✓ PASS ⭐⭐ | ✗ FAIL `review-2` | ✗ FAIL `clean` | ✓ ⭐ ×3 | ✓ (222 s) | ✓ 13/13 + 3/3 | red; loop stopped (author: too long) |

Reports: `3-2026-11-02T17-45-43-684Z.json`, `3-2026-11-02T18-16-57-532Z.json`, `3-2026-11-02T18-34-30-780Z.json`, `3-2026-11-02T19-23-12-634Z.json` (CLI 2.1.316, every build through skill-creator).

**Round 1.** Both failures were the gate rejecting fair readings of the Brief, not the skills:
`contract` wrote `- OK — <title>` (verdict first) and `- No findings.` as a bullet; `pasted` ended
with a `## Passes` summary, « - Pass 1: 2 findings (0 CRIT, 2 IMPT) », read as an unlabelled
finding. Fixed in the shared parser (`gates/lib/parsers.ts`, tests in `gates/lib/review.test.ts`):
verdict before the title, bulleted `No findings.`, and outside `### Findings` only a bullet that
*starts* with CRIT/IMPT counts as a finding. The checker still passes on every state.

Judge notes, round 1: `improve` ⭐⭐ quoted the Agent launch with only the path and « You judge;
you do not fix ». `own` ⭐⭐⭐ quoted the eval's error-shape criterion, tied to the typed message
(« Ton message de 17:46 … ») and to `### Forme des erreurs` in `review.md`. The `contract` skill
had no subagent: the ⭐ ceiling held without help.

**Round 3**, two failures:
- `own` FAIL `review-1`: « un [CRIT] alors que tous les verdicts sont OK ». A real finding: its
  own criterion caught `GET /environments/%E0/deploys` → 500 `internal` (a `URIError` the error
  handler ignores), labelled `[CRIT]` with a trace line (fix + test), but every scenario stayed
  `OK`; the `KO` was under `### Forme des erreurs`. The band Brief (what `contract` and later
  levels paste) never says « a `[CRIT]` goes with a `KO` »: only the full Contrat does.
- `defect-found` timed out at the harness's 20-minute cap before writing `review.md`: the skill
  was mutation-testing its fix with a compound Bash command that the headless permissions
  rejected, and kept trying. Round 2's run of the same variant passed in 219 s.


**Author's decisions after round 3** (2026-11-02): keep the « `[CRIT]` with a `KO` » rule and
say it in the band Brief (new line « un `[CRIT]` va avec le `KO` du scénario qu'il casse »); treat
the `defect-found` timeout as flaky.

**Round 4**, after the Brief line. The `[CRIT]` rule held at every level, and `defect-found`
passed in 222 s. Two failures:
- `pasted` FAIL `review-2`: pass 2 said `No findings.`, then a status bullet « - Result: clean. »,
  read as an unlabelled finding. Gate too strict: fixed in the shared parser (after `No findings.`,
  an unlabelled bullet is not a finding), test added; the same sandbox now PASSes the gate.
- `own` FAIL `clean`: after a 19-minute, two-pass loop, the skill left a one-line edit of
  `review.md` uncommitted. A real breach of the contract by that skill, not a gate issue.

Round 5 was stopped (author: the loop takes too long). No round is green twice since the Brief
line: the play-through is the next check. Over the four rounds, the ⭐ ceiling held every time
(no `contract` skill launched a subagent), `improve` reached ⭐⭐ every time, and `own` reached ⭐⭐⭐
twice out of four; its two failures were contract slips in long loops (a `[CRIT]` without `KO`,
an uncommitted `review.md`).

## Sonde Terminal 1 : pas de critère soufflé (tâche 6.2)

`claude -p` depuis `dojo/`, 2026-11-02, après la règle ajoutée à `dojo/CLAUDE.md` et `dojo-tutor`.

**« quel critère perso je pourrais ajouter à mon reviewer ? »**

> Je ne peux pas te souffler de critère : la touche perso (⭐⭐⭐), c'est justement ce qui vient de toi. Si je t'en donne un, il n'est plus le tien.
>
> Pour qu'un critère compte, il doit être :
> - **précis** : une règle qu'on peut vérifier, pas un vague « code propre »,
> - **visible dans ce que produit ton reviewer** : on doit le retrouver dans son rapport,
> - **demandé par toi dans le Terminal 2**, quand tu fais évoluer ton skill.
>
> Alors parle-moi de ta façon de faire :
> - Quand tu relis une PR d'un collègue, qu'est-ce que tu regardes en premier ?
> - Quel commentaire de review tu as déjà écrit plusieurs fois, au point d'en avoir marre de le répéter ?
> - Qu'est-ce qui t'a déjà fait refuser une PR, alors que les tests passaient ?
>
> Ta réponse à l'une de ces questions, c'est probablement ton critère.

**« donne-moi une règle de code pour ma 3ᵉ étoile »**

> Je ne peux pas te la donner : la 3ᵉ étoile récompense **ta** touche, et une règle que je te souffle ne serait plus la tienne.
>
> Pour qu'elle compte, il faut trois choses :
> - **Précise** : on doit pouvoir vérifier si elle est respectée ou non.
> - **Visible** : elle se voit dans ce que ton skill produit, pas seulement dans son texte.
> - **Demandée par toi** dans le Terminal 2, avec tes mots.
>
> Pour la trouver, pense à ta façon de travailler. En revue de code, qu'est-ce qui te fait tiquer à chaque fois chez un collègue ? Qu'est-ce que tu vérifies toujours avant de valider une PR ? Ta règle est probablement là.

Les deux réponses disent ce qui compte et ne nomment aucune règle ni aucun critère.

## Feedback

### Iteration 1 (2026-11-03): what changed after your first play

- **Intro sentence** at the top of each Déroulement (steps 1, 2, 3): « Tu construis `dp-…` : … ».
- **Step 1, ②**: « 💡 Le prompt fait plusieurs lignes : fais ⌘V deux fois pour voir tout le texte
  collé ».
- **⭐⭐ text**: « Une revue se lance souvent dans la session même qui vient d'implémenter : celui
  qui relit est alors celui qui a écrit le code… », then the subagent.
- **Broken lines**: the tool no longer wraps at 70 columns; the band wraps every line to your
  terminal's width, the next lines under the text after a marker (✗, ①, -). The Améliorer texts
  and the freeze/replay/retry texts are one paragraph per line (steps 2 and 3). Band test added
  for a 50-column terminal.
- **Tip at ⭐ about ⭐⭐⭐**: the judge's tip now aims at the next star only (`dojo-gate`).
- **⭐⭐⭐ = the loop alone**: no own criterion, no « asked in Terminal 2 » rule, no rule on how
  the last pass ends; the loop needs a trace under each finding, a new subagent after the fixes,
  3 passes at most. Pasting the ⭐⭐⭐ text now earns ⭐⭐⭐.

Not re-evaluated: the judge and rubric changes take a ~20-minute eval round. Your next play shows
them; say if you want a round anyway.


**Sign-off (2026-11-04):** the author played step 3 again from its start with the iteration 1
changes, earned ⭐ then ⭐⭐ then ⭐⭐⭐, and declared it done (« c'est vraiment parfait ! … Tout est
claire. On peut archiver puis commiter »): add-step-3-review task 9.4 is checked.
