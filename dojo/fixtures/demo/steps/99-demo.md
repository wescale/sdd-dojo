---
step: 99
title: Note
belt: 🟡
minutes: 5
ticket: T1
skill: note
---

## Objectif

Crée le skill `{prefix}-note` : il lit un ticket du backlog et écrit une note de synthèse sur
disque, dans `.sdd/notes/`.
Pourquoi sur disque ? Une note dans le chat disparaît au premier `/clear`. Un fichier, l'étape
suivante peut le relire.

## Contrat

- `.claude/skills/{prefix}-note/SKILL.md` a un frontmatter avec `name` et `description`
- `.sdd/notes/{ticket}.md` existe
- sa ligne 1 est la ligne 1 du ticket, recopiée telle quelle
- une section `## Risques` liste au moins 2 risques

## Prompt

```text
Utilise skill-creator pour créer un skill nommé "{prefix}-note".
À partir d'un id de ticket (par ex. {ticket}), il lit backlog/<id>.md et écrit
un court résumé du ticket (5 lignes max) dans .sdd/notes/<id>.md.
Si tu le testes, efface ensuite ce qu'il a écrit dans .sdd/notes/ : je le
lancerai moi-même dans une session neuve.

<Mes ajouts : remplace cette ligne par le contrat et ta touche perso>
```

## À faire

① Ouvre un 2ᵉ terminal, depuis le dossier cloné : `cd sandbox && claude`
② Colle ce message. ⚠ Il ne suffit pas : ajoute ce que le contrat ci-dessus exige et que le
   message ne dit pas, puis ta touche perso (ta façon de travailler). Réponds à skill-creator.
③ Teste-le dans une session neuve : quitte claude (`/exit`), relance `claude`, puis
   `/{prefix}-note {ticket}`. Un skill tout neuf n'apparaît qu'au démarrage de claude.
④ Ouvre `.sdd/notes/{ticket}.md` et relis : c'est la note que TU voulais ?
   Sinon, demande à skill-creator d'améliorer le skill et relance ③.
⑤ Reviens ici et choisis « J'ai terminé ».

## Indices

### Indice 1

Relis le contrat ligne par ligne et cherche, pour chacune, la phrase du prompt qui la couvre.
Deux lignes n'en ont pas : c'est à toi de les ajouter au skill.

### Indice 2

Un modèle suit à la lettre un format écrit dans le skill. Décris-y le fichier attendu : ce
qu'il y a en ligne 1, puis les sections, dans l'ordre.

### Indice 3

Demande à skill-creator d'ajouter au skill : « La ligne 1 de la note est la ligne 1 du ticket,
recopiée telle quelle. Termine par une section `## Risques` avec au moins deux risques
concrets. » Puis relance claude et `/{prefix}-note {ticket}`.

## Bandeau

### Déroulement

① Ouvre le terminal 2 : `cd sandbox && claude`
② Colle le prompt (📋) et complète-le avec le contrat (onglet
   📖 Brief) et ta touche perso
③ Session neuve : `/exit`, `claude`, puis `/{prefix}-note {ticket}`
④ Relis `.sdd/notes/{ticket}.md` : c'est la note que TU voulais ?
⑤ Reviens ici : ✅ Vérifier

### Brief

Objectif : `{prefix}-note` résume un ticket dans une note sur disque.

- `SKILL.md` : frontmatter avec `name` et `description`
- `.sdd/notes/{ticket}.md` existe
- sa ligne 1 est la ligne 1 du ticket, recopiée telle quelle
- une section `## Risques` liste au moins 2 risques
