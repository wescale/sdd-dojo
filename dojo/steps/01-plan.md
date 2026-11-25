---
step: 1
title: Plan
belt: 🟡
minutes: 20
ticket: T1
skill: plan
---

## Objectif

Crée le skill `{prefix}-plan` : il lit un ticket, explore le code
et écrit un dossier de changement sur disque, dans `.sdd/changes/`.
Pourquoi sur disque ? Un plan dans le chat ne survit pas à `/clear`.
Les fichiers sont le contrat entre les étapes : l'implémentation,
la revue et l'archive les reliront.

## Contrat

- `.claude/skills/{prefix}-plan/SKILL.md` a un frontmatter avec `name: {prefix}-plan` et une `description`
- un seul dossier `.sdd/changes/t1-<slug>/` (id en minuscules), avec `proposal.md`, `spec-delta.md` et `tasks.md`
- `proposal.md` a une section `## Needs your call` où chaque point commence par `[OPEN]` ou `[DECIDED]`
- `spec-delta.md` a une ligne `Domain: <domaine>`
- `spec-delta.md` a au moins 2 blocs `### Scenario: <titre>` aux titres uniques, chacun avec une ligne WHEN et une ligne THEN
- `tasks.md` a au moins 3 cases `- [ ]`, chacune terminée par une commande de validation entre backticks (par ex. `npm test`)
- chaque chemin de fichier cité dans `tasks.md` existe dans le sandbox, ou une tâche précédente le crée

## Prompt

```text
Utilise skill-creator pour créer un skill nommé "{prefix}-plan".
À partir d'un id de ticket (par ex. {ticket}), il lit backlog/<id>.md, explore
le code concerné, puis écrit le dossier .sdd/changes/<id>-<slug>/ avec
proposal.md, spec-delta.md et tasks.md.
Si tu le testes, efface ensuite ce qu'il a écrit dans .sdd/changes/ : je le
lancerai moi-même dans une session neuve.

<Mes ajouts : remplace cette ligne par le contrat et ta touche perso>
```

## À faire

① Ouvre un 2ᵉ terminal, depuis le dossier cloné : {shell}`cd sandbox && claude`
② Colle ce message. ⚠ Il ne suffit pas : ajoute ce que le contrat ci-dessus exige et que le
   message ne dit pas, puis ta touche perso (ta façon de travailler). Réponds à skill-creator.
③ Teste-le dans une session neuve : quitte claude (`/exit`), relance `claude`, puis
   `/{prefix}-plan {ticket}`. Un skill tout neuf n'apparaît qu'au démarrage de claude.
④ Ouvre `.sdd/changes/t1-…/` et relis : c'est le plan que TU voulais ?
   Sinon, demande à skill-creator d'améliorer le skill, supprime le dossier `t1-…`, et relance ③.
⑤ Reviens ici et choisis « J'ai terminé ».

## Indices

### Indice 1

Relis le contrat ligne par ligne et cherche, pour chacune, la phrase du prompt qui la couvre.
Le prompt ne parle que des trois fichiers : les sections, les marqueurs, la ligne `Domain:`, la
forme des scénarios et des tâches, les vrais chemins, c'est à toi de les ajouter au skill.

### Indice 2

Un modèle suit à la lettre un format écrit dans le skill. Décris-y chaque fichier : la section
`## Needs your call` de `proposal.md` et le marqueur au début de chaque point, la ligne
`Domain:` et la forme d'un scénario de `spec-delta.md`, la forme d'une ligne de `tasks.md`. Et
dis-lui de ne citer que des fichiers qu'il a ouverts.

### Indice 3

Demande à skill-creator d'ajouter au skill : « Le dossier est `.sdd/changes/<id en minuscules>-<slug>/`.
`proposal.md` finit par `## Needs your call` : un point par ligne, qui commence par `[DECIDED]`
(ton choix et pourquoi) ou `[OPEN]` (une question pour l'auteur du ticket). `spec-delta.md`
commence par `Domain: <domaine>`, puis au moins deux `### Scenario: <titre>` aux titres uniques,
chacun avec des lignes `- WHEN …` et `- THEN …`. `tasks.md` liste au moins trois `- [ ] <tâche>`,
chacune terminée par une commande de validation entre backticks (`npm test`, `npx vitest run …`).
Ne cite que des fichiers que tu as ouverts, ou qu'une tâche crée. » Puis supprime le dossier
`t1-…`, relance claude et `/{prefix}-plan {ticket}`.

## Bandeau

### Déroulement

Tu construis `{prefix}-plan` : à partir d'un ticket, il écrit sur disque le plan du changement.

① Ouvre le terminal 2 : {shell}`cd sandbox && claude`
② Colle le prompt (📋) et complète-le avec le contrat (onglet 📖 Brief) et ta touche perso
   💡 Le prompt fait plusieurs lignes : fais ⌘V deux fois pour voir tout le texte collé
③ Session neuve : `/exit`, `claude`, puis `/{prefix}-plan {ticket}`
④ Relis `.sdd/changes/t1-…/` : c'est le plan que TU voulais ? Sinon, améliore le skill, supprime `t1-…` et refais ③
⑤ Reviens ici : ✅ Vérifier

### Brief

Objectif : `{prefix}-plan` transforme un ticket en plan, écrit sur disque.

- `SKILL.md` : frontmatter avec `name: {prefix}-plan` et une `description`
- un seul dossier `.sdd/changes/t1-<slug>/` avec les trois fichiers
- `proposal.md` : `## Needs your call`, points `[OPEN]` ou `[DECIDED]`
- `spec-delta.md` : une ligne `Domain: <domaine>`
- `spec-delta.md` : ≥ 2 `### Scenario:` uniques, avec WHEN et THEN
- `tasks.md` : ≥ 3 `- [ ]`, finies par une commande entre backticks
- fichiers cités dans `tasks.md` : existants, ou créés plus tôt
