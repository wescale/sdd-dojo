# Étape 4 — Archive : ce que fait la solution de référence

`ref-archive` range un changement terminé : ses scénarios rejoignent la spec vivante du domaine,
et le dossier part dans l'archive.

## Ce qu'elle fait différemment

- **Elle refuse un changement inachevé.** Une seule case non cochée dans `tasks.md`, et elle ne
  déplace rien et liste les tâches restantes.
- **Elle fusionne, elle n'empile pas.** Les scénarios de `spec-delta.md` rejoignent
  `.sdd/specs/<domain>/spec.md` (créé au besoin). Un scénario qui porte le même titre qu'un
  scénario existant le **remplace** : la spec décrit le comportement actuel, pas l'historique.
  Une ligne `Source: <ID>` garde la trace du ticket d'origine.
- **Elle déplace avec `git mv`** vers `.sdd/archive/<AAAA-MM-JJ>-<id>-<slug>/`, puis commit.
  Rien ne reste dans `.sdd/changes/` pour ce ticket.

## Les habitudes à copier

1. Le nom de domaine vient de la ligne `Domain:` du spec-delta : le plan choisit, l'archive suit.
2. La spec archivée est ce que le **prochain** plan lira (voir le boss, T3) : c'est la boucle
   de connaissance de l'usine.
