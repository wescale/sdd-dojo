# Étape 3 — Review loop : ce que fait la solution de référence

`ref-review` fait relire le changement par le subagent `ref-reviewer`, note chaque passe dans
`review.md`, corrige, commit, et recommence. Trois passes au maximum.

## Pourquoi un contexte neuf

Celui qui a écrit le code est le plus mal placé pour le relire : il « sait » ce qu'il a voulu
faire et lit ce qu'il croit avoir écrit. Le reviewer est donc un subagent qui ne reçoit **que**
le chemin du dossier de changement. Il relit le ticket, `proposal.md`, `spec-delta.md`,
`tasks.md`, `notes.md`, les `.sdd/specs/` et le diff depuis le commit du plan, sans rien savoir
de l'implémentation. Il n'a que des outils de lecture, plus Bash, que sa consigne limite à
`git log/diff/show` et `npm test` : il juge, il ne corrige pas.

À chaque passe, `ref-review` lance un **nouveau** reviewer : le reviewer de la passe 2 ne connaît
pas ses propres conclusions de la passe 1, il juge le code tel qu'il est.

## Comment la boucle s'arrête

- **Passe propre** (tous les scénarios `OK`, aucun `[CRIT]` ni `[IMPT]`) : commit, fin.
- **Sinon** : correction de chaque constat, `npm test` au vert, commit `fix(<id>): review pass
  <n>`, puis nouvelle passe.
- **Après la passe 3**, s'il reste des constats : arrêt sans corriger (aucun reviewer ne
  vérifierait), et ils sont remontés à l'humain. Une boucle sans borne tourne en rond.

## Les habitudes à copier

1. Un verdict `OK`/`KO` par titre de scénario, recopié mot pour mot : la revue suit la spec.
2. Un constat cite toujours `fichier:ligne`, sinon ce n'est qu'une impression.
