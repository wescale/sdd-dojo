# Étape 4 — Archive : ce que fait la solution de référence

`ref-archive` range un changement terminé : le dossier part dans l'archive, daté, et ses
scénarios rejoignent la spec vivante du domaine, que le prochain plan lira.

## Ranger : déplacer, dater, commiter

- **Elle refuse un changement inachevé.** Une seule case non cochée dans `tasks.md`, et elle ne
  déplace rien et liste les tâches restantes.
- **Elle déplace avec `git mv`** vers `.sdd/archive/<AAAA-MM-JJ>-<id>-<slug>/` : la date du
  jour devant, le même slug. Rien ne reste dans `.sdd/changes/` pour ce ticket : ce dossier ne
  garde que le travail en cours.
- **Elle commite** (`archive(<id>): <slug>`) et vérifie que `git status --short` est vide.
- Elle range le dossier tel qu'il est : `notes.md` ou `review.md` partent avec s'ils existent,
  aucun n'est exigé.

## La spec vivante

Les scénarios de `spec-delta.md` rejoignent `.sdd/specs/<domain>/spec.md` (créé au besoin), le
domaine venant de la ligne `Domain:` : le plan choisit, l'archive suit. Sans elle, savoir ce
que fait l'app demanderait de relire chaque changement archivé. La référence va plus loin
qu'il n'en faut : un scénario de même titre **remplace** l'ancien (la spec décrit le
comportement actuel, pas l'historique), et une ligne `Source: <ID>` garde le ticket d'origine.

## Le plan suivant la lit

Le `ref-plan` installé à l'étape 1 lit `.sdd/specs/*/spec.md` avant de planifier : un nouveau
ticket reste cohérent avec ce qui est archivé (voir le boss, T3). C'est la boucle de
connaissance de l'usine.

## Les habitudes à copier

1. Un dossier daté, le même slug, un commit, un `git status` propre.
2. Le domaine vient du `Domain:` du delta.
3. Une spec n'a de valeur que si le plan suivant la lit.
