# Design

## Context

See proposal.md (Why). Step 0 today (`dojo/tools/screens.ts`, `dojo.ts`, `content.ts`):

- welcome → prefix → setup plan → gate 00 result, all before or during the setup;
- on a passed gate 00, ➡️ Suite (`big-picture`) → `app-overview` → `how-it-works` → 🚀 C'est
  parti (step 1 brief). Each is a `screen <name>` tool call; `dojo.ts` refuses them unless step 0
  has passed, sets `p.current.screen` and commits, so `state` resumes on them;
- their band text comes from `### ` subsections of `## Bandeau` in `steps/00-setup.md`, parsed by
  `bandeau()` in `content.ts`, which reports a missing subsection as a format problem;
- `panel.test.ts` renders every gallery shot (`gallery.ts`) and checks lines ≤ 70 columns
  (`WIDTH`, `columns()`) and one distinct hotkey per button.

The intro deck (`dojo/facilitator/slides/`) has eight slides: cover, why SDD, the factory, the
thesis quote, anatomy, skill-creator, how it works, go. The welcome, big-picture and
how-it-works panels already carry the cover, the factory and how it works. Three ideas exist only
in the live talk: why SDD, the thesis with the anatomy, skill-creator.

## Goals / Non-Goals

**Goals:**
- A participant alone reaches step 1 knowing what the deck tells a room, in three short panels.
- A participant in a room passes them in one press.
- Every panel from the big picture on is byte-identical to today.

**Non-Goals:**
- A solo mode, a flag or any detection of a facilitator.
- Long (non-band) versions of the intro texts: like the app-and-tickets panel, they exist only as
  band text.
- Changing the deck, `/dojo check`, `/dojo doctor`, or the clone URL.

## Decisions

### D1. The three panels' text (draft for the author)

Added to `steps/00-setup.md` under `## Bandeau`, after `### Bienvenue` (order of the file follows
the journey). Every line measured ≤ 67 columns with the band's `columns()`.

```
### Pourquoi le SDD

📄 Vibe coding : ton intention ne vit que dans le chat. Au premier
   /clear, ou quand le contexte se compacte, elle disparaît.

📁 SDD : elle vit dans des fichiers (plan, spec, tâches, revue).
   Chaque étape les relit, dans une session neuve, et la revue
   compare le code à ce qui était écrit.

🔧 OpenSpec ou spec-kit le font très bien, sans magie : des skills,
   des subagents et des fichiers Markdown. Ici, tu forges le tien.

### Tes skills

💡 « Skills are how I like to work.
    Not teaching the agent anything new. »

   Claude sait déjà planifier, coder, relire. Un skill capture TA
   façon de faire : ce que tu attends d'un plan, ce que tu vérifies
   dans une revue, l'ordre dans lequel tu avances.

🧱 Une usine, ce sont quelques briques simples :
   skill         une étape, faite à ta façon
   subagent      un contexte isolé, un regard neuf
   références    tes conventions, exemples, checklists
   fichiers      la mémoire entre les sessions, le contrat
   garde-fous    hooks, permissions, gates : ce qui ne passe pas

🤔 À chaque étape, demande-toi : moi, comment je travaille ?

### skill-creator

🛠 Tes skills, tu ne les écris pas à la main : skill-creator,
   le skill d'Anthropic qui écrit des skills, le fait avec toi.

   ① il t'interroge : l'intention, les cas, ce qu'il doit produire
   ② il écrit le SKILL.md
   ③ tu lances le skill dans une session neuve, tu juges le
     résultat, il corrige

🎯 Ton travail n'est pas d'écrire le prompt parfait : c'est de
   savoir ce que tu veux, et de juger le résultat.
```

The quote stays in English, as on the deck (participant text is French, but the quote is a
citation). Its source (Rob Shocks' video) is not on the panel: the deck's notes keep it.

### D2. Placement: one block after gate 00, before the big picture

Alternatives:
- *Before the prefix, right after the welcome*: no progress file exists yet (« Fresh clone … no
  file is created »), so a restart could not resume there; it would also delay the setup, the
  one step that can fail and needs time.
- *Interleaved in the deck's order* (why SDD → big picture → skills → skill-creator → app → how):
  closer to the talk, but it reroutes the existing chain and its tests, and the skip would have
  to jump over panels scattered in it.

One contiguous block keeps the big-picture chain as is: only the setup result's ➡️ Suite target
changes, from `big-picture` to `intro-sdd`.

### D3. Screens, actions and the skip

- Three screens `intro-sdd`, `intro-skills`, `intro-skill-creator`, added to `Screen`
  (`progress.ts`), `SetupAction` and `DESCRIPTIONS` (`screens.ts`), `HOTKEY` and `argvOf`
  (`panel.ts`, run as `screen <name>` like `big-picture`), the step 0 branch of `currentScreen`,
  and `dojo.ts`'s `screen` command (same « cet écran suit une installation réussie » guard, same
  map, error message listing them).
- ➡️ Suite uses hotkey `e`, as on the other step 0 screens.
- ⏭ Passer l'intro is its own action `skip-intro`, run as `screen big-picture`. A second
  `big-picture` button would share hotkey `e` with ➡️ Suite, which `panel.test.ts` forbids. Its
  hotkey is `n` (free on every panel today). Assumption: the label and the letter were not chosen
  by the author; changed freely at review.
- Skipping records nothing: `p.current.screen` simply becomes `big-picture`.

### D4. Parsing

`content.ts` adds the three subsections to the `bandeau()` list for setup steps and exposes them
as `setup.band.intro = { sdd, skills, skillCreator }`. A missing one is reported like a missing
`### L'app et les tickets`. Panels are built like `appOverviewPanel` (band lines as is); the
screen's `text` (conductor transcript) is the header plus the same lines.

### D5. Plans and the Pro check

> Checked 2026-11-25 (task 1.1): https://code.claude.com/docs/en/model-config says « Pro, Max,
> Ultra, Team, Enterprise, and Anthropic API: defaults to Opus 5.5 » (before v2.1.280, Pro and
> Team Standard defaulted to Sonnet); https://code.claude.com/docs/en/feature-availability lists
> no Opus exclusion for Pro; Team seats all include Claude Code. Caveats: the base Opus row of
> the plan table could not be read (page truncated), and the Pro/Max help-center article was only
> read as a summary (it names the 5-hour and weekly limits, not Opus). Worth a `/model` check on a
> Pro account. The docs now call Max 20x « Ultra ». Author's go: « Teams, Pro ou Max », with the
> quota line.

The README names « **Teams**, **Pro** ou **Max** » in both modes, with one line: « Compte environ
1h30 dans deux terminaux, avec des subagents à chaque gate : un abonnement Pro peut
atteindre sa limite d'usage en route. » This rests on Pro giving Opus in Claude Code, which is
checked first (task 1.1, Anthropic docs, via the `claude-code-guide` agent or the help center).
If Pro does not give Opus in Claude Code, the README says « **Teams** ou **Max** » and drops the
Pro line; the spec wording (« a Claude plan that gives Claude Code with Opus ») holds either way.

### D6. README « Bloqué ? »

A short section after « Dans les deux cas », for someone alone:
- pas de bandeau : version de Claude Code (host), `claude` lancé depuis `dojo/`, `/dojo`;
- installation en échec : le panneau dit quoi corriger, puis 🔁 revérifie;
- limite d'usage atteinte : la progression est gardée, reprends quand la limite revient
  (`claude` dans `dojo/`, le bandeau reprend où tu en étais);
- une étape qui ne passe pas : 🤔 indice, 🛟 Sauve-moi, ou une question tapée dans le prompt;
- tout recommencer : renvoi à « Recommencer de zéro ».

No facilitator-only command (`/dojo check`, `/dojo doctor`) is named.

### D7. Step 0 duration

`minutes: 5` in `00-setup.md` becomes `8` (three panels to read). Shown as « ⏱ ~8 min » in step
0's header only. That header is also in the transcript text (not the panel) of the big-picture,
app-and-tickets and how-it-works screens: author's go (2026-11-25) to accept that diff; their
panels stay byte-identical.

## Risks / Trade-offs

- [Three more presses before step 1 in a room] → ⏭ Passer l'intro on the first panel; the
  facilitator notes say so in one line.
- [Panels drift from the deck when the deck changes] → the deck is frozen for now; the notes
  already say a deck edit is re-read in `slides/` before commit, and this design lists which
  slides the panels mirror (D1).
- [Pro quota runs out mid-journey] → the README warns once and « Bloqué ? » says progress is
  kept; nothing in the dojo depends on the plan.
- [Resume on an old journey] → a journey saved before this change on `big-picture` or later is
  unaffected; one sitting on the gate 00 result now goes to `intro-sdd`, which is the intended
  flow.

## Migration Plan

None: no stored format changes. `progress.json` only gains three possible `current.screen`
values.
