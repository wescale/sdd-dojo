# Étape démo — Note : ce que fait la solution de référence

`ref-note` lit `backlog/<id>.md` et écrit `.sdd/notes/<id>.md` : le titre du ticket, une
synthèse de 5 lignes au plus, puis une section `## Risques`.

## Ce qu'elle fait différemment

- **Elle écrit le format attendu dans le skill**, bloc de code compris : la ligne 1, la
  synthèse, puis `## Risques`. Le modèle le suit à la lettre.
- **Chaque risque cite son critère d'acceptation.** Pas de risque générique : chacun vient
  d'une règle, d'une borne ou d'un cas d'erreur du ticket.

## L'habitude à copier

Quand une étape a un contrat, recopie chaque ligne du contrat dans le skill sous forme de règle.
