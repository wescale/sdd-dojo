# Étape 1 — Plan : ce que fait la solution de référence

`ref-plan` lit le ticket, explore le code, puis écrit trois fichiers dans
`.sdd/changes/<id>-<slug>/` : `proposal.md`, `spec-delta.md` et `tasks.md`. Elle ne code rien.

## Ce qu'elle fait différemment

- **Elle explore avant d'écrire.** Elle ouvre les fichiers qu'elle va citer, leurs tests et les
  helpers existants (validation, format d'erreur, constantes partagées). Résultat : aucun chemin
  inventé dans `tasks.md`.
- **Elle sépare ce qu'elle décide de ce qu'elle demande.** Sous `## Needs your call`, chaque
  ligne commence par `[DECIDED]` ou par `[OPEN]`. `[OPEN]` est réservé à deux critères
  d'acceptation qui se heurtent sur une même requête, ou à un critère qui se lit de deux façons
  donnant des réponses différentes (statut, erreur ou sortie affichée), quand aucune ligne du
  ticket, du code ou de `.sdd/specs/` ne tranche exactement ce cas (une analogie ne tranche rien).
  Le reste est `[DECIDED]`, avec le `fichier:ligne` ou la ligne du ticket, relu pour vérifier.
- **Elle replanifie après une réponse.** Relancée sur un dossier existant, elle garde chaque
  ligne `[DECIDED]` telle quelle et aligne `spec-delta.md` et `tasks.md` dessus.
- **Un scénario par règle.** Le cas nominal, puis un scénario WHEN/THEN par borne, par règle et
  par cas d'erreur des critères d'acceptation, avec des valeurs concrètes.
- **Chaque tâche se vérifie.** Elle se termine par une commande entre backticks, et la dernière
  lance `npm test`.

## Les habitudes à copier

1. Écrire le format attendu de chaque fichier directement dans le skill : le modèle le suit à la
   lettre.
2. Donner au skill une règle pour poser une question (« seulement si rien ne la tranche ») plutôt
   que de le laisser deviner.
