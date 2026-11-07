# Design

## Context

The dojo tool already knows a `bonus: true` frontmatter key: `tools/content.ts` parses it, and
`countedSteps`/`position` leave a bonus step out of « étape N/M » (shown as « bonus »). Nothing
else treats it apart. Today a step after step 5 would get the normal menu (✅ Vérifier, 🛟),
`advance` would refuse to leave it until it passes, `allPassed` (🥋, 🧘) would wait for it, and
the end screen would list it on the score card.

The boss material is spread over: `solutions/skills/ref-auto/`, `notes/step-6.md`,
`states/step-6/`, `manifest.json` (step 6), `tools/build-states.ts` (step 6: `/ref-auto T3`),
`tools/check-states.ts` (`STEPS` up to 6, step 6 checks, the T3 suite), `states/build-log.json`
(three `/ref-auto T3` runs), `gates/lib/implement.ts` (`"t1" | "t3"`), `gates/acceptance/`
(`t3.acceptance.test.ts`, `reference/t3.patch`, selftest cases, README),
`sandbox-template/backlog/T3.md` and its copy in every state, `steps/00-setup.md` (Vue d'ensemble
and L'app et les tickets), `notes/step-4.md`, both READMEs and the design doc.

The two retro skills the bonus draws on (read 2026-11-07):
- `perso-retro` (author's factory): one session (current, or by id); collect the corrections
  (said wrong, rephrased, rejected a tool call, fixed a file by hand, had to make a call the
  factory should have raised); trace each to what should have stopped it (nothing covered it /
  covered but did not hold / tried and reverted); impact-sorted table, one fix per root cause;
  « checked facts only »; nothing applied until the user picks numbers.
- Matt Pocock's `retro` (mattpocock/skills, `skills/engineering/retro/SKILL.md`): suggests
  improvements to the agent's *environment*, by category (navigation, automated checks, coding
  standards for the reviewer, steering files, tool economy, no-ops, information access);
  mechanical errors get a deterministic check rather than a written rule; standards belong to
  the reviewer, which has the least context pressure.

The sandbox guard (`blockReadsOutsideWorkingDirectories`, deny rules) keeps a sandbox session
from reading outside `sandbox/`, so a retro there cannot open past transcripts under
`~/.claude/projects/`.

## Goals / Non-Goals

**Goals:**
- A bonus a participant can try in about 10 minutes after step 5, with one seed prompt, that
  leaves them a skill they will reuse after the workshop.
- Bonus steps that cost nothing to the score: never block the end, never change the belt or an
  achievement.
- No boss left anywhere a participant or the facilitator can see it.

**Non-Goals:**
- No gate, rubric, judge, evals, reference skill or rescue for the bonus (author, 2026-11-07).
- No band mod change: the buttons map to existing actions.
- No rebuild of `states/step-1…5`.

## Decisions

### D1. Bonus texts (French, for the author's review)

Frontmatter: `step: 6`, `title: Retro`, `belt: ★`, `minutes: 10`, `skill: retro`,
`bonus: true`, no `ticket`, no `freeze`.

Objectif: « Chaque fois que tu corriges ton usine à la main, elle a échoué une fois. Construis
`{prefix}-retro` : il relit ta session, retrouve chaque correction que tu as dû faire, remonte au
skill `{prefix}-*` qui l'a laissée passer et te propose le changement qui l'empêche de revenir.
C'est un bonus : rien n'est vérifié ni noté, l'idée est à toi. Elle vient de la retro de l'usine
que tu verras en fin de session, et du skill `retro` de Matt Pocock :
https://github.com/mattpocock/skills/tree/main/skills/engineering/retro »

Prompt:
```text
Utilise skill-creator pour créer un skill "{prefix}-retro" que je lance moi-même en fin de session (disable-model-invocation: true).
Il relit la session en cours et liste chaque correction que j'ai dû faire : une erreur que j'ai signalée, une consigne que j'ai reformulée, une action que j'ai refusée, un fichier que j'ai corrigé à la main.
Pour chaque correction, il retrouve le skill ou l'agent {prefix}-* de .claude/ qui tournait, et ce qui aurait dû l'empêcher.
Il propose un changement par correction, dans un tableau numéroté, et rien n'est appliqué avant mon choix.
Ne le lance pas : je le lancerai moi-même.

<Mes ajouts : remplace cette ligne par ta touche perso>
```

À faire:
① Terminal 2, dans `sandbox/` : construis `{prefix}-retro` avec skill-creator et le prompt (📋).
② `/exit` puis `claude` : un skill créé dans la session n'apparaît qu'après un redémarrage.
③ Sers-toi de ton usine sur du vrai travail, par exemple : tranche les `[OPEN]` de T2 et lance
   `/{prefix}-implement T2`. Corrige-la dès qu'elle se trompe, dans cette même session.
④ Toujours dans cette session : `/{prefix}-retro`. Lis le tableau, choisis les changements.
⑤ Session neuve : relance le skill corrigé. L'erreur revient-elle ? Puis 🏁 Terminer le parcours.

Indices:
1. « Une correction, c'est un moment où tu as dû intervenir : tu as dit que c'était faux,
   reformulé ta demande, refusé une action ou corrigé un fichier toi-même. Une session sans
   correction ? Ta retro doit le dire, pas en inventer. »
2. « Pour remonter à la cause, ta retro relit le `SKILL.md` du skill qui tournait, et ses agents.
   Soit rien ne couvrait l'erreur, soit la consigne existait mais n'a pas tenu (trop vague,
   enfouie, contredite) : les deux ne se corrigent pas de la même façon. »
3. « Un bon changement est petit et vérifiable : quel fichier, quelle phrase, et comment tu
   verras qu'il marche. Ce qu'un test ou un script peut repérer tout seul tient mieux qu'une
   phrase de plus dans le skill. »

Bandeau, Déroulement (≤ 70 columns per line):
```
Tu construis `{prefix}-retro` : tes corrections deviennent des changements de tes skills.

① Terminal 2 : construis `{prefix}-retro` avec skill-creator (📋)
② `/exit` puis `claude`
③ Sers-toi de ton usine sur du vrai travail ; corrige-la quand elle se trompe
④ Même session : `/{prefix}-retro`, choisis les changements à appliquer
⑤ Session neuve : relance le skill corrigé, puis 🏁 Terminer

📖 L'idée : le skill retro de Matt Pocock
https://github.com/mattpocock/skills/tree/main/skills/engineering/retro
```

Bandeau, Brief:
```
Objectif : ★ bonus, ton usine apprend de tes corrections.

- pas de gate ni d'étoile : essaie, garde ce qui te sert
- {prefix}-retro relit ta session et liste tes corrections
- une correction → le skill fautif → un changement proposé
- rien n'est appliqué avant ton choix
```

The hints stay on how to build a retro, never on a rule for the participant's `<p>-*` skills
(solution policy). Hint 3 echoes Pocock's « mechanical → check » without naming a check.

### D2. Bonus steps in the tool

- **Format** (`content.ts`): with `bonus: true`, a missing `## Contrat` gives `contrat: []`, and
  `### Brief` needs its goal line but no `- ` line. Every other rule is unchanged, and
  a non-bonus step without Contrat still fails.
- **Brief** (`screens.ts`): no « 📜 Ce que le gate vérifiera » block when `contrat` is empty.
- **Menu** (`stepMenu`): a bonus step gets 🏁 Terminer le parcours (action `advance`),
  🤔 Un indice (`hint`) and 📜 Revoir la consigne (`brief`); `panel.ts` keeps the labels short.
  Reusing `advance` means no new action type and no band change.
- **Leaving** (`scoring.advance`): a bonus step needs no pass; the next step, or the end.
  Alternative rejected: marking the bonus « passed » on 🏁, which would move the belt to ★ and
  make 🥋 depend on it.
- **Refusals**: `gateProblem` and the rescue plan refuse a bonus step (« le bonus n'est pas
  vérifié : essaie l'idée, puis 🏁 Terminer le parcours »). `dojo.ts context --gate` throws the same
  error, and the conductor runs it first, so `/dojo gate` stops before dispatching the gate
  agent and relays the message. Plain `context` still answers on a bonus step: `dojo-tutor`
  needs it for questions about the participant's retro.
- **Scoring**: `allPassed` and `no-help-all` run over non-bonus steps; 🥋 and 🧘 can therefore be
  awarded on step 5's result. `beltOf` is unchanged (a bonus is never passed).
- **End screen and progress**: the score card lists non-bonus steps only; the progress tab shows
  the bonus as one line « ★ Retro — bonus, non noté », with no stars.
- **Panels for review**: `gallery.ts` renders for a bonus step its brief, a hint and the end
  screen reached through 🏁 (`npm run dojo -- screens --step 6` → `.dojo/panels-step-6.txt`).

### D3. Removing the boss

Delete the files listed in the proposal. Then: `manifest.json` entries 1–5; `build-states.ts`
without step 6 and without the `/ref-auto` `[OPEN]` resume; `check-states.ts` `STEPS = 1…5`, no
step 6 branch, no T3 suite; `implement.ts` suite name `"t1"`; `selftest.ts` and the acceptance
README for T1 only; `build-log.json` loses its three step 6 runs (it describes the states that
exist). `backlog/T3.md` goes from the template and from `states/step-1…5` at once, so the
checker's « unchanged files carry over » still holds; no rebuild. The demo fixture
(`fixtures/demo/.../step-99/backlog/T3.md`) goes too if its tests compare it with the template,
else it stays (it is not shipped content).

Setup texts: Vue d'ensemble « puis 🟤 tu l'améliores (T2), et ★ en bonus, ta retro. »;
L'app et les tickets drops the T3 line. `notes/step-4.md` drops « (voir le boss, T3) ».
The main specs' Purpose lines of `catalog-backlog` (« three tickets (T1–T3) ») and
`ticket-acceptance` (« T1 and T3 », « boss gates ») are edited by hand at archive time.

### D4. Retro scope: the current session

The seed works on the current session, as both sources do by default. Reading a past session by
id would need `~/.claude/projects/`, which the sandbox guard blocks; a participant who wants it
can add it as their own touch and allow the path themselves. The hints do not suggest it.

### D5. Docs

Design doc: §1 success criteria (no `<p>-auto`, `<p>-retro` as bonus), §2, §4 (`06-retro.md`,
no `06.ts`/`rubrics/06.md`, no T3 suite, no `ref-auto`), §6 (two tickets), §7 (★ row: unchecked,
built here), §13 (« boss is bonus » → « the retro is an unchecked bonus »), §14 (final run from
setup to the end screen, through the bonus). `tools/README.md`: the `bonus` key also drops the
contract and the gate. `solutions/README.md`: states and notes 1–5.

## Risks / Trade-offs

- [A session with no correction gives an empty retro] → ③ asks for real work and hint 1 says an
  empty retro is a valid answer.
- [skill-creator runs the retro right away, on its own building session] → the prompt says « Ne
  le lance pas », as at step 5.
- [Nothing checks the bonus, so a broken bonus brief goes unnoticed] → the format check parses
  it, the panels are generated for the author's play-through, and the band shows it like any
  brief.
- [Deleting T3 from the states without a rebuild hides a drift] → `npm run solutions:check`
  must stay green on 1–5; if it does not, the checker names the state.

## Migration Plan

A participant mid-journey keeps `progress.json`: after step 5 they now reach the bonus instead of
the end. A journey already `finished` stays on its end screen. A sandbox created earlier still
has `backlog/T3.md`; nothing reads it.
