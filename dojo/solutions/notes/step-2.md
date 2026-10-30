# Étape 2 — Implement : ce que fait la solution de référence

`ref-implement` exécute `tasks.md` dans l'ordre, coche chaque case une fois sa commande verte,
écrit `notes.md` et fait un commit local avec `npm test` au vert.

## Ce qu'elle fait différemment

- **Elle refuse de démarrer sur un `[OPEN]`.** Elle ne modifie aucun fichier, liste les
  questions et demande à l'auteur de les réécrire en `[DECIDED] <réponse>`. Le plan est un
  contrat : on ne code pas une ambiguïté.
- **Une case cochée = une commande passée.** Chaque tâche finit par sa commande de validation.
  Si elle échoue trois fois, le skill s'arrête et rapporte au lieu d'insister.
- **Les écarts sont écrits, pas cachés.** Toute différence avec `tasks.md` ou `spec-delta.md`
  (mauvais chemin, meilleure approche, étape manquante) va sous `## Deviations` dans
  `notes.md`, avec la raison.
- **Elle reprend où elle s'est arrêtée.** Si des cases sont déjà cochées, une exécution
  précédente s'est arrêtée en route : elle repart de la première case non cochée.

## Les habitudes à copier

1. Faire de la condition d'arrêt (`[OPEN]`) la toute première étape du skill.
2. Terminer par une vérification explicite : `npm test` vert, puis `git status --short` vide.
