# Boss — Auto : ce que fait la solution de référence

`ref-auto` enchaîne plan → implement → review loop → archive sur un ticket, ici T3.

## Ce qu'elle fait différemment

- **Chaque phase repart du disque.** Implement et archive tournent chacune dans un subagent dont
  la consigne est : « Lis `.claude/skills/ref-<phase>/SKILL.md` et suis-le pour `<ID>` ».
  Aucune phase n'hérite de la conversation de la précédente : seuls les fichiers de `.sdd/` font
  le lien, comme entre deux personnes.
- **Le plan et la review restent dans la conversation principale**, parce qu'un subagent ne
  peut pas lancer ses propres subagents : le plan de l'étape 5 lance `ref-blindspot`, la review
  lance un `ref-reviewer` neuf à chaque passe. Le plan passe en premier, la conversation est
  donc encore vide.
- **Elle s'arrête sur un `[OPEN]`.** Après le plan, si une question reste ouverte, elle la
  montre et s'arrête avant d'implémenter. On relance `/ref-auto T3` une fois la réponse écrite
  en `[DECIDED]` : les phases déjà faites sont sautées.
- **Elle vérifie entre les phases** : fichiers présents, cases cochées, `npm test` vert,
  dossier archivé.

## La boucle de connaissance

T3 dit seulement « mêmes conventions que la liste par environnement ». Le plan les retrouve dans
`.sdd/specs/`, archivé à l'étape 4 (tri, `limit`, format d'erreur), et cite ce fichier.

## L'habitude à copier

Un orchestrateur court qui délègue aux skills existants, plutôt qu'un gros skill qui recopie
tout.
