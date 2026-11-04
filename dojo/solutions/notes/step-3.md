# Étape 3 — Review loop : ce que fait la solution de référence

`ref-review` fait relire le changement par le subagent `ref-reviewer`, note chaque passe dans
`review.md`, corrige en traçant chaque correction sous son constat, commite, et fait relire à
nouveau. Trois passes au maximum.

## Pourquoi un relecteur indépendant

Celui qui a écrit le code est le plus mal placé pour le relire : il « sait » ce qu'il a voulu
faire et lit ce qu'il croit avoir écrit. Le reviewer est donc un subagent qui ne reçoit **que**
le chemin du dossier de changement : ni la conversation, ni un résumé, ni un diff commenté. Il
relit lui-même le ticket, `proposal.md`, `spec-delta.md`, `tasks.md`, `notes.md` s'il existe,
les `.sdd/specs/` et le diff depuis le commit du plan. Il n'a que des outils de lecture, plus
Bash, que sa consigne limite à `git log/diff/show` et `npm test` : il juge, il ne corrige pas.

## Une boucle traçable

- **Sous chaque constat**, `ref-review` écrit sa correction (le fichier et le test qui la
  prouve) ou pourquoi il ne corrige pas : le reviewer suivant vérifie sur pièce.
- **Un reviewer neuf à chaque passe** : celui de la passe 2 ne connaît pas ses conclusions de la
  passe 1, il juge le code tel qu'il est.
- **Passe propre** (tous les scénarios `OK`, aucun `[CRIT]` ni `[IMPT]`) : commit, fin.
- **Après la passe 3**, s'il reste des constats : arrêt sans corriger (aucun reviewer ne
  vérifierait), et ils sont remontés à l'humain. Une boucle sans borne tourne en rond.

## Les habitudes à copier

1. Un verdict `OK`/`KO` par titre de scénario, recopié mot pour mot : la revue suit la spec.
2. Un constat cite toujours `fichier:ligne` d'un fichier qui existe, sinon ce n'est qu'une
   impression.
3. Le relecteur reçoit le chemin, rien d'autre, et ne touche à rien.
4. Chaque correction se lit sous son constat, avec son test.
