# Étape 2 — Implement : ce que fait la solution de référence

`ref-implement` exécute `tasks.md` dans l'ordre, coche chaque case une fois sa commande verte,
vérifie que chaque scénario a son test, écrit `notes.md` et fait un commit local avec
`npm test` au vert.

## Ce qu'elle fait différemment

- **Elle s'arrête net sur un `[OPEN]`.** C'est sa toute première étape : tant que
  `proposal.md` a un point `[OPEN]`, elle ne modifie aucun fichier, liste les questions et
  demande à l'auteur de les réécrire en `[DECIDED] <réponse>`. Le plan est un contrat : on ne
  code pas une ambiguïté.
- **Une case cochée = une commande passée.** Chaque tâche finit par sa commande de validation.
  Si elle échoue trois fois, le skill s'arrête et rapporte au lieu d'insister.
- **Chaque scénario a son test.** Avant le commit, elle reprend les `### Scenario:` de
  `spec-delta.md` un par un, cherche le test qui le couvre dans `tests/` et écrit ceux qui
  manquent. Des tâches toutes vertes ne prouvent pas que la spec est couverte.
- **Les écarts sont écrits, pas cachés.** Toute différence avec `tasks.md` ou `spec-delta.md`
  (mauvais chemin, meilleure approche, étape manquante, test ajouté) va sous `## Deviations`
  dans `notes.md`, avec la raison. La revue de l'étape 3 le lira.

## Les habitudes à copier

1. Faire de l'arrêt sur `[OPEN]` la toute première étape du skill, en le nommant.
2. Avant de commiter, confronter les scénarios de la spec aux tests, pas seulement aux tâches.
3. Écrire les écarts au plan dans `notes.md`, sous `## Deviations`, avec leur raison.
