---
step: 5
title: Unknowns
belt: 🟤
minutes: 20
ticket: T2
skill: plan
---

## Objectif

Ton usine tourne : sers-t'en sur un nouveau ticket. {ticket} se présente comme un « petit
nettoyage, faible risque ». Lance ton `{prefix}-plan` dessus, tel quel, et relis ce qu'il te
propose. Pour aller plus loin après l'étape : *A field guide to Claude Fable: finding your
unknowns*, https://claude.com/resources/articles/a-field-guide-to-claude-fable-finding-your-unknowns

## Contrat

- `.claude/skills/{prefix}-plan/SKILL.md` a un frontmatter avec `name: {prefix}-plan` et une `description`
- un seul dossier `.sdd/changes/t2-<slug>/` (id en minuscules), avec `proposal.md`, `spec-delta.md` et `tasks.md`
- `proposal.md` a une section `## Needs your call` où chaque point commence par `[OPEN]` ou `[DECIDED]`
- `spec-delta.md` a une ligne `Domain: <domaine>`
- `spec-delta.md` a au moins 2 blocs `### Scenario: <titre>` aux titres uniques, chacun avec une ligne WHEN et une ligne THEN
- `tasks.md` a au moins 3 cases `- [ ]`, chacune terminée par une commande de validation entre backticks (par ex. `npm test`)
- chaque chemin de fichier cité dans `tasks.md` existe dans le sandbox, ou une tâche précédente le crée

## Prompt

```text
Utilise skill-creator pour améliorer mon skill "{prefix}-plan".
Ne le lance pas : je le lancerai moi-même dans une session neuve.

<Mes ajouts : remplace cette ligne par le texte ⭐⭐ (après ton premier ✅)>
```

## À faire

① Terminal 2, dans `sandbox/` : une session `claude` neuve (`/exit` puis `claude` si besoin).
② Lance `/{prefix}-plan {ticket}` : ton skill tel quel, rien à construire.
③ Relis `.sdd/changes/t2-…/proposal.md` : qu'est-ce que ce changement pourrait casser ?
④ Reviens ici : ✅ Vérifier. Après ⭐, ⭐ Améliorer : améliore `{prefix}-plan` avec le prompt
   (📋), supprime `.sdd/changes/t2-…/`, session neuve, refais ②, puis revalide.
⑤ Reviens ici et choisis « J'ai terminé ».

## Indices

### Indice 1

Les ✗ sont les mêmes vérifications qu'à l'étape 1, sur {ticket} : lis chaque message.

### Indice 2

Un seul dossier `.sdd/changes/t2-<slug>/`, id en minuscules : supprime les autres.

### Indice 3

Si ton skill ne connaît que T1, fais-lui lire `backlog/<id>.md` pour l'id qu'on lui donne, et
nommer le dossier `<id en minuscules>-<slug>`. Puis supprime les dossiers `t2-…`, relance claude
et `/{prefix}-plan {ticket}`.

## Bandeau

### Déroulement

Tu exécutes `{prefix}-plan` sur {ticket}, tel quel : rien à construire.

① Terminal 2, dans `sandbox/` : une session `claude` neuve
② `/{prefix}-plan {ticket}` : ton skill tel quel
③ Relis `.sdd/changes/t2-…/proposal.md` : que pourrait casser ce changement ?
④ Reviens ici : ✅ Vérifier. Après ⭐, ⭐ Améliorer : améliore le skill (📋), supprime `t2-…`, session neuve, refais ②
⑤ Choisis « J'ai terminé »

📖 Pour aller plus loin : « A field guide to Claude Fable: finding your unknowns »
https://claude.com/resources/articles/a-field-guide-to-claude-fable-finding-your-unknowns

### Brief

Objectif : rien à construire pour ⭐ : ton `{prefix}-plan` planifie {ticket}.

- `SKILL.md` : frontmatter avec `name: {prefix}-plan` et une `description`
- un seul dossier `.sdd/changes/t2-<slug>/` avec les trois fichiers
- `proposal.md` : `## Needs your call`, points `[OPEN]` ou `[DECIDED]`
- `spec-delta.md` : une ligne `Domain: <domaine>`
- `spec-delta.md` : ≥ 2 `### Scenario:` uniques, avec WHEN et THEN
- `tasks.md` : ≥ 3 `- [ ]`, finies par une commande entre backticks
- fichiers cités dans `tasks.md` : existants, ou créés plus tôt

## Améliorer

### ⭐⭐

{ticket} a l'air sans risque, et `npm test` restera vert. Pourtant `scripts/release-notes.ts` lit `currentVersion` dans `GET /services`, et aucun test ne le couvre : après le renommage, les notes de version afficheraient `undefined`, en silence. Ton plan l'a-t-il vu ? C'est un « unknown unknown » : un risque que personne n'a pensé à chercher. Pour ⭐⭐, avant d'écrire, ton `{prefix}-plan` lance un subagent neuf qui chasse les unknown unknowns avec une seule question : « qu'est-ce qui surprendrait quelqu'un qui implémente ce changement ? ». Chaque surprise que le ticket ne tranche pas devient une question `[OPEN]` pour son auteur.

📖 L'idée vient de « A field guide to Claude Fable: finding your unknowns » :
https://claude.com/resources/articles/a-field-guide-to-claude-fable-finding-your-unknowns

### ⭐⭐⭐

Un angle mort sans preuve n'est qu'un doute. Pour ⭐⭐⭐, ton subagent prouve chaque surprise : `chemin:ligne`, le symbole, ce qui casse, et s'il est couvert par un test (oui/non).
