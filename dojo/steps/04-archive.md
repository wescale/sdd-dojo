---
step: 4
title: Archive
belt: 🔵
minutes: 10
ticket: T1
skill: archive
freeze: true
---

## Objectif

Crée le skill `{prefix}-archive` : il range le changement {ticket} terminé dans l'archive.
Pourquoi un skill plutôt qu'un `mv` à la main ? Il range chaque ticket de la même façon (un
dossier daté, le même nom, un commit), et `.sdd/changes/` ne garde que le travail en cours. Le
dojo a commité ta revue (« dojo: review {ticket} ») : 🔄 Rejouer {ticket} y revient.

## Contrat

- `.claude/skills/{prefix}-archive/SKILL.md` a un frontmatter avec `name: {prefix}-archive` et une `description`
- le dossier `.sdd/changes/t1-<slug>/` est déplacé (pas copié) vers `.sdd/archive/<AAAA-MM-JJ>-t1-<slug>/`, date du jour, même `<slug>`
- plus aucun dossier `.sdd/changes/t1-*`
- l'archive est commitée, au moins un commit suit « dojo: review {ticket} »
- `git status` est propre (ton usine, `.claude/`, est ignorée par git)

## Prompt

```text
Utilise skill-creator pour créer un skill nommé "{prefix}-archive".
À partir d'un id de ticket (par ex. {ticket}), il range le changement terminé
.sdd/changes/<id>-<slug>/ dans l'archive.
Ne le lance pas : je le lancerai moi-même dans une session neuve.

<Mes ajouts : remplace cette ligne par le contrat>
```

## À faire

① Terminal 2, dans `sandbox/` : une session `claude` neuve (`/exit` puis `claude` si besoin).
② Colle ce message. ⚠ Il ne suffit pas : remplace sa dernière ligne par ce que le contrat exige
   et que le message ne dit pas. Réponds à skill-creator.
③ Teste-le dans une session neuve : quitte claude (`/exit`), relance `claude`, puis
   `/{prefix}-archive {ticket}`. Un skill tout neuf n'apparaît qu'au démarrage de claude.
④ Regarde `.sdd/archive/` et `git log` : le dossier est-il rangé comme tu le voulais ? Sinon,
   améliore le skill avec skill-creator, appuie sur 🔄 Rejouer {ticket} ici (le changement
   revient dans `.sdd/changes/`, ton skill reste), puis refais ③.
⑤ Reviens ici et choisis « J'ai terminé ».

## Indices

### Indice 1

Relis le contrat ligne par ligne et cherche, pour chacune, la phrase du message qui la couvre.
Le message dit seulement « range dans l'archive » : le nom daté `<AAAA-MM-JJ>-t1-<slug>`, le
déplacement plutôt que la copie, le commit et le `git status` propre n'y sont pas.

### Indice 2

Décris dans le skill comment se déroule une exécution : trouver le dossier du ticket dans
`.sdd/changes/` (et, si tu veux, vérifier que toutes les cases de `tasks.md` sont cochées) ;
le déplacer avec `git mv` vers le dossier daté, même slug ; commiter ; vérifier que
`git status --short` n'affiche plus rien.

### Indice 3

Demande à skill-creator d'ajouter au skill : « Déplace le dossier avec
`git mv .sdd/changes/<id>-<slug> .sdd/archive/$(date +%F)-<id>-<slug>` (crée `.sdd/archive/`
au besoin, garde le slug tel quel). Plus rien de ce ticket ne doit rester dans `.sdd/changes/`.
Puis `git add -A .sdd`, `git commit -m "archive(<id>): <slug>"`, et vérifie que
`git status --short` n'affiche rien. » Puis 🔄 Rejouer {ticket} ici, relance claude et
`/{prefix}-archive {ticket}`.

## Bandeau

### Déroulement

Tu construis `{prefix}-archive` : il range le changement {ticket} terminé dans un dossier daté de `.sdd/archive/`, et commite.

① Terminal 2, dans `sandbox/` : une session `claude` neuve
② Colle le prompt (📋) et complète-le avec le contrat (📖 Brief)
③ Session neuve : `/exit`, `claude`, puis `/{prefix}-archive {ticket}`
④ Regarde `.sdd/archive/` et `git log` : rangé comme tu le voulais ? Sinon, améliore le skill, 🔄 Rejouer {ticket}, puis refais ③
⑤ Reviens ici : ✅ Vérifier

### Brief

Objectif : `{prefix}-archive` range {ticket} dans l'archive.

- `SKILL.md` : `name: {prefix}-archive` et une `description`
- le dossier est déplacé, pas copié : `.sdd/archive/<AAAA-MM-JJ>-t1-<slug>/`
- date du jour, même `<slug>` que dans `.sdd/changes/`
- plus aucun `.sdd/changes/t1-*`
- l'archive est commitée, `git status` propre

## Améliorer

### ⭐⭐

Ton archive range le dossier… et la connaissance part avec : pour savoir ce que fait l'app, il faudrait relire chaque changement archivé. Pour ⭐⭐, ton skill fusionne les scénarios de `spec-delta.md` dans une spec vivante, `.sdd/specs/<domain>/spec.md` (le domaine vient de la ligne `Domain:`), créée au besoin, et la commite avec l'archive.

### ⭐⭐⭐

Une spec que personne ne lit ne sert à rien. Pour ⭐⭐⭐, ton `{prefix}-plan` lit `.sdd/specs/` avant de planifier, pour que le prochain ticket reste cohérent avec ce qui est archivé.
