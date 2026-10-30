# Étape 5 — Angles morts : ce que fait la solution de référence

Le piège de T2 : `scripts/release-notes.ts` lit `currentVersion` dans `GET /services`, et aucun
test ne le couvre. Renommer le champ garde `npm test` vert et casse le script en silence.

## Ce que fait la référence

- **Un subagent dédié, `ref-blindspot`.** Une seule question : « qu'est-ce qui surprendrait
  quelqu'un qui implémente ce changement ? ». Il cherche chaque identifiant touché dans **tout**
  le dépôt (scripts, configs, docs, seed), pas seulement dans `src/` et `tests/`, et vérifie si
  un test couvre chaque usage.
- **Des preuves, pas des intuitions.** Chaque ligne du rapport a la forme
  `chemin:ligne — symbole — pourquoi ça compte — couvert par un test ? oui/non`.
- **`ref-plan` le lance avant d'écrire la proposition**, puis transforme chaque usage non couvert
  que le changement casse en question `[OPEN]` pour l'auteur du ticket : migrer le script dans ce
  changement, ou garder les deux champs le temps d'une transition ? Ce n'est pas au plan de
  trancher. Les autres constats deviennent des tâches ou des `[DECIDED]`.

## Pourquoi une version séparée de `ref-plan`

La version des étapes 1 à 4 ne parle jamais d'angles morts, pour ne pas gâcher la découverte de
l'étape 5. La version de l'étape 5 ajoute seulement l'appel au subagent et la règle `[OPEN]`.

## Les habitudes à copier

1. Poser la question de la surprise à un contexte neuf, qui n'a pas déjà « compris » le ticket.
2. Exiger `chemin:ligne` pour chaque constat : un angle mort sans preuve n'est qu'un doute.
