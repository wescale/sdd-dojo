# SDD Dojo — Hands-on Design

> Working title: **« SDD : forge ta propre usine agentique en 2h »**
> Date: 2026-10-04 · Status: design approved in brainstorming, pending spec review

## 1. Purpose

A 2-hour hands-on for the monthly knowledge-exchange day. Goal: **demystify Spec-Driven
Development (SDD)** by having each participant build *their own* minimal SDD factory in Claude
Code, phase by phase, guided by an interactive, gamified guide ("the Dojo") that validates each
step with automatic gates.

Inspired by the author's `perso-*` factory (itself inspired by OpenSpec), but educational, not
production-ready: every participant ends with a small, personal factory and the understanding to
grow it.

### Audience & constraints

- IT professionals (Dev and Ops) with intermediate Claude Code experience.
- All participants have a Claude Code Teams subscription.
- Duration: ~2h — 10 min intro, ~90 min hands-on, 15 min wrap-up.
- Participant-facing language: **French** (dojo screens, briefs, hints, achievements).
  Code, skill names, and prompts to paste: English.
- **Model: Opus only** (see §9). The workshop is tested exclusively with Opus; other models are
  out of scope.

### Success criteria

- A participant who never wrote a skill finishes steps 0–5 within ~90 min, using rescue at most
  once or twice.
- Participants never need to know or type any dojo command other than `/dojo`.
- Each participant leaves with a working factory in their sandbox: `<p>-plan`, `<p>-implement`,
  `<p>-review`, `<p>-archive`, `<p>-blindspot` (+ `<p>-retro` if they try the bonus).
- Participants can explain: why artifacts live on disk, what a skill / subagent is, why review
  runs in a fresh context, and how a factory improves iteratively.

## 2. Session unfolding

| Time | Block |
|---|---|
| 0:00–0:10 | **Intro** (Claude slides, §3) |
| 0:10–1:45 | **Hands-on** — steps 0–5 + bonus, self-paced, gated |
| 1:45–2:00 | **Wrap-up** — live demo of the real `perso-*` factory (auto-implement + review loop); reveal "the Dojo you just used *is* a mini-factory" (skills, subagents, state file, hooks); comparison with OpenSpec / spec-kit; what you'd customise for your team |

### Two-terminal model

```
┌─ Terminal 1: DOJO ─────────────────┐   ┌─ Terminal 2: WORK ──────────────────┐
│ cd dojo && claude → /dojo          │   │ cd sandbox && claude                │
│ guided, menu-driven, never writes  │   │ skill-creator builds <p>-plan, …    │
│ participant files (except rescue)  │   │ /<p>-plan T1 → .sdd/changes/…       │
│ statusline: belt / step / stars    │   │ /clear between phase runs           │
└────────────────────────────────────┘   └─────────────────────────────────────┘
               reads ../sandbox · writes dojo/.dojo/progress.json
```

## 3. Intro content (10 min)

1. **Why SDD** — vibe coding vs spec-driven; chat memory dies, intent dies with it.
2. **Unknowns** — the four quadrants from Anthropic's *"A field guide to Claude Fable: finding
   your unknowns"*. Quote: *"Every explainer, brainstorm, interview, prototype, and reference is
   a cheap way to find out what you didn't know before it gets expensive to fix."*
3. **The pipeline** — plan → implement → review loop → archive. **Files on disk are the contract
   between stages**: any stage can run in a fresh session.
4. **Anatomy of a factory, demystified** — a skill = a stabilised prompt + a folder; a subagent =
   an isolated context with its own lens; a state file = memory across sessions. Nothing more.
5. **skill-creator, your best friend** — it interviews you about intent, writes `SKILL.md`
   (frontmatter, triggers, steps), and iterates with you. Today nobody writes a skill by hand:
   your job is to know *what* you want and to judge the result.
6. **How the workshop works** — two terminals, the per-step loop (§5.2), type `/dojo` once.

## 4. Repository layout

One repo to clone, containing everything. The dojo lives in `dojo/`; the sandbox app ships as a
template inside it and is **copied to `sandbox/`** (gitignored) at setup, as an independent git
repo. Everything the workshop creates stays inside the cloned folder.

```
sdd-dojo/                              ← the one cloned repo
├── README.md                          FR: prerequisites + "cd dojo && claude → /dojo"
├── .gitignore                         sandbox/
├── dojo/                              ← Terminal 1
│   ├── .claude/
│   │   ├── settings.json              model, statusline, SessionStart hook, gate-script allowlist,
│   │   │                              additionalDirectories: ["../sandbox"]
│   │   ├── skills/dojo/SKILL.md       the conductor (state machine, screens, menus, policy)
│   │   ├── agents/
│   │   │   ├── dojo-gate.md           runs gate script + judge rubric → compact JSON
│   │   │   └── dojo-tutor.md          answers questions needing sandbox files; never gives solutions
│   │   └── hooks/ session-start.sh  statusline.sh
│   ├── steps/00-setup.md … 06-retro.md brief · contract · prompt to paste · 3 hints (06: bonus, no contract)
│   ├── gates/
│   │   ├── 00.ts … 05.ts              deterministic checks → JSON {checks:[{id,ok,msg}]}
│   │   ├── lib/                       markdown parsing, git helpers, frontmatter
│   │   └── acceptance/                hidden vitest suite for T1 (step 2 gate), run against the sandbox
│   ├── rubrics/01.md … 05.md          judge rubric per checked step
│   ├── solutions/
│   │   ├── skills/  ref-plan/ ref-implement/ ref-review/ ref-archive/   (no reference for the bonus)
│   │   ├── agents/  ref-blindspot.md ref-reviewer.md
│   │   └── states/  step-1/ … step-5/ sandbox state at the END of each step
│   ├── achievements.json
│   ├── screens/                       ASCII banner, belts, celebration frames
│   ├── sandbox-template/              the Catalog app (§6), never edited by participants
│   ├── facilitator/                   slides/ (the intro deck's source), notes.md
│   └── .dojo/progress.json            gitignored, created at setup
│
└── sandbox/                           ← Terminal 2, created by setup (gitignored)
    ├── .git/                          its own `git init` + initial commit
    ├── .claude/settings.json          model pinned to Opus
    ├── .claude/skills/ .claude/agents/  the participant's factory grows here
    ├── src/ tests/ scripts/ backlog/  copy of dojo/sandbox-template/
    └── .sdd/                          created by the participant's plan skill
```

Design rules:

- **`sandbox/` is gitignored and has its own git repo**: participant commits (implement) never
  touch the outer repo, `git pull` of dojo fixes never conflicts with participant work, and the
  sandbox `git log` contains only the participant's own commits (simple gates).
- **Nothing Claude-related at the repo root** — no `CLAUDE.md`, no `.claude/`. Claude Code reads
  `CLAUDE.md` from parent folders, so anything at the root would leak into the participant's
  sandbox session. The dojo's `.claude/` lives in `dojo/`, a sibling of `sandbox/`, so a session
  started in `sandbox/` never sees dojo skills. (To verify during implementation.)
- **Static permissions**: `../sandbox` is declared once in the committed
  `dojo/.claude/settings.json`; setup writes no settings.
- **Restarting** = delete `sandbox/` and re-run setup.

## 5. The Dojo (interactive guide)

> **Decided 2026-10-31 (change `add-dojo-band`): the dojo lives in a band above the prompt.** On
> CLI 2.1.316 the model never printed the screens before its `AskUserQuestion` menus, and a
> question dialog hides any band. The screens and menus moved into a Claude Code mod
> (`dojo/.claude/skills/dojo-band/`) that draws a band from the panel the dojo tool writes
> (`.dojo/panel.json`). The model keeps the gate, the rescue comparison and questions. Terminal
> only: the desktop app is not supported for now.

### 5.1 Principles

- **No command to learn.** `claude` started in `dojo/` shows the dojo in a band above the prompt
  (bandeau): the step title, three tabs (🧭 Déroulement, 📖 Brief, 📊 Progression), the next actions as
  buttons with hotkeys, and a last line with prefix, belt, step, stars and achievements. A restart
  or `/clear` resumes from `.dojo/progress.json`. `/dojo` is only a refresh; `/dojo gate` and
  `/dojo compare` are what the ✅ Vérifier and 🔍 Comparer buttons run.
- **Screens are panels**, written by the dojo tool, drawn by the band as is: the model never prints
  or rewords one. Panels are short; the long texts (welcome, big picture, how it works, the step 1
  brief) are presented live by the facilitator. Each step file has a `## Bandeau` section with the
  band's short versions.
- **Menus are band buttons.** Deterministic actions (setup, hint, advance, progress, rescue…) run
  the tool without a model turn; the gate and the rescue comparison go through `/dojo`.
- **Free questions anytime, typed in the prompt.** The band stays on the same screen while the
  model answers; the brief's Déroulement says *« ❓ Une question ? Tape-la dans le prompt. »*. The
  rules for answers (below, and the tutor) live in `dojo/CLAUDE.md`, so they apply without `/dojo`.
- **Solution policy**: concepts, hints, pointers to docs, and explanations of the participant's
  own gate feedback are fine. A request for the solution is gently declined:
  *« Je ne peux pas te donner la solution — c'est le bouton 🛟 Sauve-moi. Mais voici une piste : … »*
- **📋 Copier le prompt** puts the step's prompt (prefix filled in) on the clipboard; when the copy
  fails, a 📋 Prompt view shows it in the band, and it is always in `dojo/.dojo/prompts/step-N.txt`.
- **Transparency**: before doing anything on the filesystem (setup, rescue) the dojo shows what it
  will create (tree view) and the exact commands, and asks for confirmation.
- **Context hygiene** — isolate anything that reads files, keep conversation inline:

| Activity | Where | Why |
|---|---|---|
| Gate (script + judge) | subagent `dojo-gate` → ~15 lines JSON | reads sandbox and diffs; biggest bloat risk |
| Question needing the participant's files | subagent `dojo-tutor` (no-solution rule built in) | same |
| Concept question | inline | short, benefits from conversation context |
| Rescue | inline | file operations + confirmation |

### 5.2 Flow

Each box below is a panel in the band; the lettered options are its buttons.

```
 claude (in dojo/)
   │
   ├─ progress.json exists? ──yes──► "Bon retour ! Tu en étais à …" ──► [current screen]
   │ no
   ▼
 ① WELCOME      banner + what we'll build in 1h30 (3 lines)
 ② SETUP        tree of what will be created + exact commands → prefix question → "On lance ?"
 ③ BIG PICTURE  ASCII: pipeline + two terminals + the per-step loop
 ④ HOW IT WORKS "Aucune commande à retenir : je te propose toujours la suite.
                Tu travailles dans le terminal 2, puis tu reviens ici."
 ⑤ STEP BRIEF   ─────────────────────────────────────────────────┐
 ⑥ MENU         A ✅ J'ai terminé, valide mon étape              │
                B 🤔 Je suis bloqué, un indice (3 niveaux)        │
                C 🛟 Sauve-moi (solution de référence, ⭐ fixe)   │
                D 📋 Revoir la consigne / ma progression         │
                (a question: typed in the prompt)                │
                   │ A                                           │
                   ▼                                             │
 ⑦ GATE         dojo-gate subagent: script ✓ → judge ⚖ (≈30–60s) │
                   ├─ PASS → 🎉 stars, belt, achievements
                   │         → "Étape suivante" ─┘ / "Améliorer pour la 3ᵉ étoile" / pause
                   └─ FAIL → good / missing / 1 tip
                             → "J'ai corrigé, revalide" / B / C
 ⑧ FINISH       ⚫ black belt, tree of *their* factory, scorecard (stars + achievements),
                their own touches quoted back, closing line « Ton usine est à toi :
                continue de l'améliorer. Tape /dojo quand tu veux revoir ton parcours. »
```

Every phase step follows the same participant loop, rendered in the brief:

```
 ① BRIEF    the dojo shows goal (as a call to action), contract, prompt to paste, ticket
 ② BUILD    Terminal 2: paste the prompt, add what the contract asks that the prompt
            doesn't say, add your own twist, answer skill-creator
 ③ RUN      restart claude (/exit, then claude), then /<p>-<phase> <ticket>
            (a skill created in a session is not listed after /clear until claude restarts)
 ④ INSPECT  read what it produced — is it what YOU wanted? If not → back to ②
 ⑤ GATE     back in the dojo → "J'ai terminé"
```

### 5.3 Screen mockups

In the band (mockups: https://claude.ai/artifact/TG994fq23nj5GEhhNVjxns), the step 1 brief:

```
╭────────────────────────────────────────────────────────────────────────╮
│ ÉTAPE 1/5 · PLAN · dp-plan                                             │
│                                                                        │
│ 1: 🧭 Déroulement    2: 📖 Brief    3: 📊 Progression                  │
│ ━━━━━━━━━━━━━━━━━━──────────────────────────────────────────────────── │
│                                                                        │
│ ① Ouvre le terminal 2 : cd sandbox && claude                           │
│ ② Colle le prompt (📋), complète-le : le contrat, puis ta touche perso │
│ ③ Session neuve : /exit, claude, puis /dp-plan T1                      │
│ ④ Relis .sdd/changes/t1-…/ : c'est le plan que TU voulais ?            │
│    Sinon, améliore le skill, supprime t1-… et refais ③                 │
│ ⑤ Reviens ici : ✅ Vérifier                                            │
│                                                                        │
│ ❓ Une question ? Tape-la dans le prompt.                              │
│                                                                        │
│ [ ✅ Vérifier ]  [ 🤔 Indice ]  [ 🛟 Sauve-moi ]                       │
│ [ 📋 Copier le prompt ]  [ 📋 Voir le prompt ]                         │
│                                                                        │
│ 🥋 dp │ ⚪ Plan 1/5 │ ⭐ 0 │ 🏆 0                                      │
╰────────────────────────────────────────────────────────────────────────╯
```

The mockups below are the long text screens of the first design. Their content now sits in the
panels' Déroulement and Brief tabs, in short form, and their `❯` menus are band buttons; the long
versions are the facilitator's. `npm run dojo -- screens --content .` writes every panel of the
real steps to `.dojo/panels-step-N.txt` for review.

**Setup**

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 ⚪ ÉTAPE 0 — INSTALLATION                                ⏱ ~5 min
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 Voici ce que je vais faire, rien de plus :

 sdd-dojo/
 ├── dojo/                    ← tu es ici (le dojo, on n'y touche pas)
 │   └── sandbox-template/    ← l'app modèle
 └── sandbox/                 ← ✨ NOUVEAU : ton terrain de jeu
     ├── src/ tests/ scripts/    copie de sandbox-template/
     ├── backlog/T1.md T2.md     les tickets à traiter
     └── .claude/skills/         ← ton usine poussera ici

 Commandes exécutées :
   1. cp -r sandbox-template ../sandbox
   2. cd ../sandbox && npm install
   3. git init && git commit -m "initial catalog app"
   4. npm test                          → doit être vert ✅

❯ Ton préfixe d'usine (tes skills s'appelleront <préfixe>-plan, …) :
  A dp (tes initiales)   B …ou tape le tien
❯ On lance ?
  A ✅ Vas-y   B ❓ Une question d'abord
```

**Step brief (Plan)** — every phase brief follows this ①–⑤ structure.

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🟡 ÉTAPE 1/5 — PLAN                                    ⏱ ~20 min
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🎯 Crée le skill dp-plan : il lit un ticket, explore le code et
    écrit un dossier de changement sur disque.
    Pourquoi sur disque ? Un plan dans le chat ne survit pas à /clear —
    les fichiers sont le contrat entre les étapes.

 📜 Ce que le gate vérifiera
   □ .sdd/changes/<id>/proposal.md   contient « Needs your call »
   □ .sdd/changes/<id>/spec-delta.md scénarios WHEN/THEN
   □ .sdd/changes/<id>/tasks.md      cases à cocher, chaque tâche
                                     finit par une commande de validation

 👉 À faire dans un 2ᵉ terminal
   ① Ouvre-le :        cd sdd-dojo/sandbox && claude
   ② Colle ce message. ⚠ Il ne suffit pas : ajoute ce que le contrat
      ci-dessus exige et que le message ne dit pas, puis ta touche
      perso (ta façon de travailler). Réponds à skill-creator :
      ┌──────────────────────────────────────────────────────────┐
      │ Use skill-creator to create a skill named "dp-plan".     │
      │ Given a ticket id (e.g. T1), it reads backlog/<id>.md,   │
      │ explores the relevant code, then writes                  │
      │ .sdd/changes/<id>-<slug>/ with proposal.md,              │
      │ spec-delta.md and tasks.md.                              │
      │ My additions: ……                                         │
      └──────────────────────────────────────────────────────────┘
   ③ Teste-le dans une session neuve :  /exit, relance claude, puis /dp-plan T1
   ④ Ouvre .sdd/changes/t1-…/ et relis : c'est le plan que TU voulais ?
      Sinon, demande à skill-creator d'améliorer le skill et relance ③.
   ⑤ Reviens ici et choisis « J'ai terminé ».

❯ Que veux-tu faire ?   (…ou pose-moi une question)
  A ✅ J'ai terminé, valide mon étape
  B 🤔 Je suis bloqué, un indice
  C 🛟 Sauve-moi (solution de référence, ⭐ fixe)
  D 📋 Ma progression
```

**Gate — PASS with ⭐⭐⭐**

```
  ✓ proposal.md  ✓ spec-delta.md (4 scénarios)  ✓ tasks.md (6 tâches)
  ⚖ Juge : les tâches citent de vrais fichiers (src/routes/deploys.ts)
     👍 Ta touche : tu imposes 2 alternatives argumentées par décision

        ⭐⭐⭐   🟡 CEINTURE JAUNE
        🏆 Succès débloqué : « Premier sang »

❯ Prêt pour l'étape 2 — Implement ?
  A 🚀 C'est parti   B ☕ Pause (tape /dojo pour reprendre)
```

**Gate — PASS with ⭐⭐ (upgrade offered)**

```
  ✓ proposal.md  ✓ spec-delta.md (4 scénarios)  ✓ tasks.md (6 tâches)
  ⚖ Juge : plan solide, scénarios testables

        ⭐⭐   🟡 CEINTURE JAUNE
     Ton skill fait le job, mais il ressemble à tout le monde.
     Qu'est-ce que TOI tu veux de plus ? Ta façon de travailler, tes exigences.

❯ A 🚀 Étape suivante   B ⭐ Améliorer pour la 3ᵉ étoile   C ☕ Pause
```

**Gate — FAIL**

```
  ✓ proposal.md   ✓ spec-delta.md   ✗ tasks.md : aucune tâche n'a d'étape de validation
     👍 Bonne exploration du code, décisions bien argumentées
     👎 Une tâche sans validation = impossible de savoir quand cocher
     💡 Ajoute à ton skill : « chaque tâche se termine par une commande de vérification »
❯ A 🔁 J'ai corrigé, revalide   B 🤔 Indice   C 🛟 Sauve-moi
```

### 5.4 Rescue

`dojo/solutions/states/step-N/` is a snapshot of a successful sandbox at the end of step N
(change folder, code patch, ticked boxes, archived spec as relevant). Rescue, after showing what
it will do and asking confirmation:

1. installs the reference skill/agent for the step, renamed to the participant's prefix;
2. moves the participant's own artifacts aside to `*.mine/` (nothing is lost);
3. applies the snapshot and commits it in the sandbox;
4. explains what the reference skill does differently from theirs;
5. marks the step 🛟 with ⭐, fixed (it is the reference skill, not theirs).

Downstream steps therefore always build on a known-good state.

Rescue is **available immediately** on every step (no prior attempt required); the fixed ⭐ is
enough of a deterrent.

### 5.5 Gamification

- **Stars measure the factory, not the path** to build it:

| Stars | Meaning | Decided by |
|---|---|---|
| ⭐ | blocking checks pass — the skill does the job | gate script |
| ⭐⭐ | output quality is good — grounded, testable, coherent | judge rubric |
| ⭐⭐⭐ | **the participant's own touch** — how they work, their specifics, their own judgment calls, i.e. at least one rule in the skill that comes from neither the seed prompt nor the contract. Quoted back on screen | judge rubric |

- **Re-gating to upgrade**: allowed as many times as wanted, best result kept — but only while
  the step is current (until the participant moves to the next step), because later steps change
  the artifacts an earlier gate inspects.
- **Hints never cost stars** (asking for help is encouraged); they only count against
  🧘 *Sans filet*.
- **Rescue** = ⭐, fixed.
- **Belts** (overall progress): ⚪ setup → 🟡 plan → 🟠 implement → 🟢 review → 🔵 archive →
  🟤 unknowns. Step 5 is the last checked step; the ★ bonus (retro) never changes the belt, and
  never counts for 🥋 or 🧘.
- **Statusline** (Terminal 1): `🥋 dp │ 🟠 Implement 2/5 │ ⭐ 6 │ 🏆 2`
- **Achievements** (`achievements.json`):

| Achievement | Condition |
|---|---|
| 🩸 Premier sang | first gate passed |
| 🔍 Chasseur d'angles morts | gate 05 passes and an `[OPEN]` item of T2's `proposal.md` names `release-notes` (any star count) |
| 🧘 Sans filet | all steps passed without any hint or rescue |
| 🔁 Boucle vertueuse | review loop ran ≥ 2 passes |
| ♻️ Forgeron | upgraded a step from ⭐⭐ to ⭐⭐⭐ by improving the skill |
| 📚 Archiviste | step 4 passed |
| 🥋 Ceinture noire | every checked step (1–5) passed |

### 5.6 State file

`.dojo/progress.json` (gitignored):

```json
{
  "prefix": "dp",
  "sandboxPath": "../sandbox",
  "startedAt": "2026-…",
  "current": { "step": 2, "screen": "menu" },
  "steps": {
    "1": { "status": "passed", "attempts": 2, "hints": 1, "rescued": false,
           "stars": 3, "bestStarsAt": "…", "touch": "2 alternatives par décision",
           "t2FirstPlanAt": null }
  },
  "achievements": ["premier-sang"]
}
```

## 6. Sandbox app: "Catalog" (service catalog / deploy registry)

**Stack:** TypeScript, Express, vitest + supertest, in-memory store seeded from JSON. No DB, no
Docker: `npm install && npm test` is the whole setup. Chosen because it is the most widely
understood stack in the audience and close to `perso-*`; the domain is familiar to both Dev and
Ops.

```
sandbox/
├── src/
│   ├── app.ts                  exports buildApp() — also imported by hidden acceptance suites
│   ├── server.ts
│   ├── routes/ services.ts  deploys.ts
│   ├── domain/ service.ts  deploy.ts
│   ├── store/catalog-store.ts  in-memory + seed.json
│   └── lib/ env.ts  version.ts    ENVIRONMENTS, compareVersions(), …
├── scripts/release-notes.ts    consumes GET /services and reads `currentVersion` (untested, on purpose)
├── tests/ services.test.ts  deploys.test.ts
├── backlog/ T1.md  T2.md
└── .claude/settings.json       { "model": "opus" }
```

The app must stay small (~10 source files) and readable in 5 minutes.

### Tickets

| Ticket | Used in | Content | What it exercises |
|---|---|---|---|
| **T1** | steps 1–4 | `GET /environments/:env/deploys` — deploys of one environment, newest first, `?limit=` (default 10, max 50) | real edge cases: unknown env → 404 (via `ENVIRONMENTS`), invalid limit → 400 — material for spec scenarios and review |
| **T2** | step 5 | "Rename `currentVersion` → `version` in `GET /services` and add `lastDeployedAt`" | **the planted landmine**: `scripts/release-notes.ts` parses `currentVersion`, has no test → the change passes `npm test` yet breaks the release script. Expected outcome: a question to the ticket author (migrate the script / keep both fields temporarily?) |

## 7. Steps

| # | Step | ~min | Belt | Participant builds (via skill-creator) | Runs on |
|---|---|---|---|---|---|
| 0 | Setup | 5 | ⚪ | — (dojo does it, with confirmation) | — |
| 1 | Plan | 20 | 🟡 | `<p>-plan`: ticket → `.sdd/changes/<id>-<slug>/` with proposal, spec-delta, tasks | T1 |
| 2 | Implement | 20 | 🟠 | `<p>-implement`: blocks on OPEN items, executes tasks, ticks boxes, records deviations in `notes.md`, commits locally (bonus: inline vs subagents mode) | T1 |
| 3 | Review loop | 15 | 🟢 | `<p>-review` + a reviewer subagent: one verdict per spec scenario, CRIT/IMPT findings into `review.md`, review→fix up to N passes; run in a fresh session | T1 |
| 4 | Archive | 10 | 🔵 | `<p>-archive`: fold spec-delta into `.sdd/specs/<domain>/spec.md`, move change folder to `.sdd/archive/<date>-<id>-<slug>/` | T1 |
| 5 | Improve the factory: unknown unknowns | 20 | 🟤 | ⭐: nothing, the current `<p>-plan` plans T2 as is. ⭐⭐ (Améliorer **reveals** the missed consumer): a blind spot subagent dispatched by `<p>-plan`, uncovered surprises as `[OPEN]`; re-plan T2. ⭐⭐⭐: each finding with `path:line` and test coverage. Last checked step | T2 |
| ★ | Bonus: retro | 10 | — | `<p>-retro`: reads the current sandbox session, traces each correction the participant made to the `<p>-*` skill that let it through, proposes one change per correction, applies nothing before their pick. **Unchecked**: no contract, gate, judge, stars, rescue or reference; menu 🏁 Terminer le parcours / 🤔 / 📜; not on the score card (`steps/06-retro.md`, `bonus: true`) | — |

**Timing is tight by design.** Speeds will vary; steps 2–3 are the heaviest (real code
generation and review, several minutes per run) and the likely rescue points. No cuts are
planned: participants who don't finish can **complete the workshop later on their own** — the
repo is theirs, and `/dojo` resumes from `progress.json`. The wrap-up says so explicitly.

Step 5 is deliberately last: as in real life, you build a factory, use it, discover a gap, and
improve it. Participants experience the miss *before* the fix; 5a is never penalised.

Step 5 unfolds as (simplified 2026-11-06, `add-step-5-unknowns`): plan T2 with the current
factory, as is (⭐, gate 05 = step 1's plan checks on T2) → the ⭐⭐ Améliorer text **reveals**
that `scripts/release-notes.ts` reads `currentVersion`, has no test, and would break silently →
add a blind spot subagent ("what would surprise someone implementing this?") dispatched by
`<p>-plan` → delete `t2-…` and re-plan T2 → the plan now raises an `[OPEN]` question for the
ticket author (⭐⭐, judged) → each finding carries `path:line` and its test coverage (⭐⭐⭐).
No freeze and no reveal screen. **If the first plan already caught the landmine** (possible with
Opus), 🔍 *Chasseur d'angles morts* is awarded at once, and ⭐⭐ still asks for the subagent so the
*next* trap is caught too.

**Seed prompts can never pass a gate on their own.** Each brief has a seed prompt (5–10 lines)
that covers only the basics (e.g. for plan: read ticket → explore code → write the 3 files). The
contract shown on the same screen requires 1–2 things the seed doesn't mention (for plan: a
`Needs your call` section, WHEN/THEN scenarios, a validation command per task, only real file
paths). The gap is not a trick — it is written in the contract — but the participant must read it
and turn it into instructions for their skill. Beyond that, the seed leaves room for their own
touch (⭐⭐⭐) and never mentions blind spots (setting up step 5).

| | Plan example |
|---|---|
| Seed prompt | read ticket → explore code → write proposal.md, spec-delta.md, tasks.md |
| Contract adds (blocking) | `Needs your call` · WHEN/THEN scenarios · validation cmd per task · real file paths only |
| Own touch (⭐⭐⭐) | anything else the participant decides |

## 8. Gates

### 8.1 Mechanics

- `/dojo` → menu A → conductor dispatches `dojo-gate` subagent with `{step, prefix, sandboxPath}`.
- `dojo-gate` runs `npx tsx dojo/gates/0N.ts <sandboxPath> <prefix>` → JSON checks. If any
  blocking check fails → verdict `FAIL` (0 stars), no judge. Otherwise `PASS` with ⭐, and the
  judge applies `dojo/rubrics/0N.md` (when the step has one) to award ⭐⭐ (quality) and ⭐⭐⭐
  (own touch). The judge never blocks a step.
- Returned shape: `{verdict, stars, checks:[{id, ok, msg}], judge?:{quality, touch?, good[], missing[], tip}}`.
- The conductor renders the result, updates `progress.json`, computes stars and achievements.
- Gates **do not re-run** the participant's skill (too slow); they inspect the skill file and the
  artifacts it already produced.
- Objective cores (hidden acceptance suites, path-existence check, `release-notes` grep) make
  verdicts reproducible; the judge adds coaching on top.

### 8.2 Per-step checks

| Step | ✓ Script (blocking) | ⚖ Judge rubric |
|---|---|---|
| 0 Setup | sandbox exists, git repo with initial commit, `node_modules` present, `npm test` green, prefix set, skill-creator installed | — |
| 1 Plan | `<p>-plan/SKILL.md` valid frontmatter (`name`, `description`) · `.sdd/changes/t1-*/` has the 3 files · proposal has a `Needs your call` heading · spec-delta has ≥ 2 WHEN/THEN scenarios · tasks has ≥ 3 checkboxes, each with a validation command · every file path cited in tasks.md exists in the sandbox | scenarios cover unknown env and limit bounds? tasks independently doable? skill generic (not hardcoded to T1)? |
| 2 Implement | skill exists and mentions blocking on OPEN items · commits beyond the initial one · clean working tree · `npm test` green · **hidden T1 acceptance suite green** · all boxes ticked · `notes.md` exists · test files changed in the diff | diff matches tasks? notes honest about deviations? |
| 3 Review loop | skill exists and dispatches a subagent · `review.md` with ≥ 1 pass block · every spec-delta scenario title appears with a verdict · findings use CRIT/IMPT labels · commits after review if fixes were applied | spot-check 2 findings: real? any scenario marked OK that the hidden suite fails? |
| 4 Archive | `.sdd/specs/<domain>/spec.md` contains T1 scenarios · change folder under `.sdd/archive/<date>-t1-*` · nothing left in `.sdd/changes/t1-*` | — |
| 5 Unknowns (plan T2) | gate 01's checks on `.sdd/changes/t2-*/` (shared plan gate); no subagent, `release-notes`, commit or clean tree required | ⭐⭐: `<p>-plan` dispatches a subagent before writing · an `[OPEN]` item names `release-notes` for the author. ⭐⭐⭐: each finding with `path:line` and test coverage |

## 9. Model policy

The workshop is designed and tested **with Opus only**; other models may produce different
artifacts, gate verdicts, and timings.

- `dojo/.claude/settings.json` and `dojo/sandbox-template/.claude/settings.json` set
  `"model": "opus"`, so both terminals start on Opus without participant action.
- `dojo-gate` and `dojo-tutor` agents declare `model: opus` explicitly (judge consistency).
- The statusline reads the current model from its input and shows a warning
  (`⚠ modèle ≠ Opus`) if a participant switched model.
- The README and the intro slide state the requirement; the setup screen repeats it.
- Reference solutions are produced and validated on Opus.

## 10. CFP (French)

**Titre :** *SDD : forge ta propre usine agentique en 2h*
(alternatives : « Le Dojo SDD : démystifier le Spec-Driven Development en le construisant »,
« Ton usine à specs, avec Claude Code »)

> Le *Spec-Driven Development* (OpenSpec, spec-kit…) promet de remplacer le « vibe coding » par
> un flux maîtrisé : on planifie, on implémente, on revoit, on archive. Mais derrière les
> frameworks, pas de magie : quelques skills, des sous-agents et des fichiers Markdown qui servent
> de contrat entre les étapes.
>
> Dans cet atelier pratique, chacun forge **sa propre usine SDD** dans Claude Code avec l'aide de
> *skill-creator*, phase après phase : plan → implémentation → boucle de revue → archivage. Puis
> on la fait évoluer en lui ajoutant une passe de détection des « inconnues inconnues ». Un dojo
> interactif — lui-même construit avec Claude Code — valide chaque étape par des *gates*
> automatiques, distribue indices, étoiles et ceintures, et vous sort de l'impasse si besoin.
>
> Vous repartez avec une usine qui vous ressemble, et surtout avec la compréhension pour la faire
> grandir.
> *Prérequis : usage courant de Claude Code (abonnement Teams). Durée : 2h.*

## 11. Facilitator material

- `facilitator/slides/` — the source of the intro deck, a Claude slides deck (the claude.ai
  Slides Artifact type) in French and in the WeScale 2026 charter: `project/deck.json` and one
  HTML file per slide, with speaker notes. Eight slides: cover, why SDD, the factory the
  participants build, a quote (« Skills are how I like to work »), the anatomy of a factory,
  skill-creator, how the workshop works, and a screenshot of the two terminals (no Unknowns slide: participants discover them at step 5). The
  deck is published from this folder; an edit made on claude.ai is read back before committing.
- `facilitator/notes.md` — one page: agenda, the deck's link, what to check before the session,
  what to watch for (steps 2–3 are the likely rescue points), wrap-up talking points.
- The full rehearsal checklist planned here was dropped on 2026-11-07 (author): gates, evals and the
  author's per-step play-throughs (§14) are the only checks.

## 12. Out of scope (v1)

- **Live leaderboard** (v2 sketch): opt-in at setup; facilitator publishes a claude.ai artifact
  page with a shared database (prefix, belt, stars, last step); the dojo writes a row after each
  passed gate; projected live. Only progress is shared, never code. Needs a per-account write
  permission check first.
- PR / release / deploy stages, Jira integration.
- Non-Opus models, non-TypeScript sandbox variants.
- Anti-cheating: reference solutions are readable in the repo; this is a learning context.

## 13. Risks & open points

| Risk | Mitigation |
|---|---|
| 90 min is tight for 5 steps | rescue keeps everyone moving; the retro is an unchecked bonus; step timings are estimates, rescue covers the slow ones |
| skill-creator not available / invoked differently on some setups | setup gate checks availability; brief prompt says "use skill-creator", and the fallback is asking Claude directly |
| Judge verdicts vary between runs | objective checks are blocking; judge only awards ⭐⭐/⭐⭐⭐ and coaching, never blocks a step |
| Participant edits the dojo repo or sandbox template | rescue/setup work from snapshots; "restart" = delete sandbox + re-run setup |
| Dojo session context grows over 1h30 | file-reading work in subagents; state on disk; `/dojo` resumes after `/clear` |
| Usage limits hit mid-session (heavy Opus use for ~90 min on Team plan seats) | facilitator checks seat type and limits beforehand; pre-session email mentions it; rescue is the fallback |
| Statusline / settings key names drift across Claude Code versions | verify against current docs during implementation; the setup gate and the README state the minimum Claude Code version |

## 14. Build process (decided 2026-10-30)

The gates and the dojo are built step by step, not in layers: each step gets its gate and its
dojo screens in one change, and the next step starts only once it is declared done. A finished
step's contract is locked, so later steps rarely force a rebuild of earlier reference states
(`solutions:build --from <n>` covers the case when it happens).

- **`add-foundations`** — gate runner and its JSON shape (§8.1), `dojo-gate` agent and judge,
  a minimal `/dojo` (brief, menu, result screen), `progress.json`, and the `claude -p` eval
  harness. Covered by automated tests, then accepted by the author, who also reviews the full
  brief of every screen it contains.
- **One change per step** (`add-step-1-plan` with the setup screen, then steps 2–6), each run
  as a loop:
  1. build the step's gate, rubric and dojo screens (brief, hints, result);
  2. run evals with `claude -p`: simulated participants built from the brief at three levels
     (seed prompt only → FAIL; contract followed → ⭐ or ⭐⭐; own rule added → ⭐⭐⭐), the same
     sandbox judged 3 times (stars must agree), and deliberately broken copies of
     `states/step-N` (must FAIL);
  3. fix and rerun, at most 3 rounds; stop early after two all-green rounds in a row; if still
     red after round 3, report to the author instead of looping;
  4. rebuild `states/step-N` only when the step's contract changed and the gate no longer
     passes on it (the checker decides);
  5. hand the step to the author, who plays it as a real participant from a short test note
     (how to start, what to try, what to expect); feedback goes to `feedback/step-N.md`;
  6. iterate on that feedback, then declare the step done and commit (one branch per step).
- `claude -p` cannot drive the dojo's menus, so evals test screens from fixtures and the gate
  behind them; the interactive flow is judged in the author's play-through.
