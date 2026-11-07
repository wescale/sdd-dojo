---
step: 6
title: Retro
belt: ★
minutes: 10
skill: retro
bonus: true
---

## Objectif

Chaque fois que tu corriges ton usine à la main, elle a échoué une fois. Construis
`{prefix}-retro` : il relit ta session, retrouve chaque correction que tu as dû faire, remonte au
skill `{prefix}-*` qui l'a laissée passer et te propose le changement qui l'empêche de revenir.
C'est un bonus : rien n'est vérifié ni noté, l'idée est à toi. Elle vient de la retro de l'usine
que tu verras en fin de session, et du skill `retro` de Matt Pocock :
https://github.com/mattpocock/skills/tree/main/skills/engineering/retro

## Prompt

```text
Utilise skill-creator pour créer un skill "{prefix}-retro" que je lance moi-même en fin de session (disable-model-invocation: true).
Il relit la session en cours et liste chaque correction que j'ai dû faire : une erreur que j'ai signalée, une consigne que j'ai reformulée, une action que j'ai refusée, un fichier que j'ai corrigé à la main.
Pour chaque correction, il retrouve le skill ou l'agent {prefix}-* de .claude/ qui tournait, et ce qui aurait dû l'empêcher.
Il propose un changement par correction, dans un tableau numéroté, et rien n'est appliqué avant mon choix.
Ne le lance pas : je le lancerai moi-même.

<Mes ajouts : remplace cette ligne par ta touche perso>
```

## À faire

① Terminal 2, dans `sandbox/` : construis `{prefix}-retro` avec skill-creator et le prompt (📋).
② `/exit` puis `claude` : un skill créé dans la session n'apparaît qu'après un redémarrage.
③ Sers-toi de ton usine sur du vrai travail, par exemple : tranche les `[OPEN]` de T2 et lance
   `/{prefix}-implement T2`. Corrige-la dès qu'elle se trompe, dans cette même session.
④ Toujours dans cette session : `/{prefix}-retro`. Lis le tableau, choisis les changements.
⑤ Session neuve : relance le skill corrigé. L'erreur revient-elle ? Puis 🏁 Terminer le parcours.

## Indices

### Indice 1

Une correction, c'est un moment où tu as dû intervenir : tu as dit que c'était faux, reformulé ta
demande, refusé une action ou corrigé un fichier toi-même. Une session sans correction ? Ta retro
doit le dire, pas en inventer.

### Indice 2

Pour remonter à la cause, ta retro relit le `SKILL.md` du skill qui tournait, et ses agents. Soit
rien ne couvrait l'erreur, soit la consigne existait mais n'a pas tenu (trop vague, enfouie,
contredite) : les deux ne se corrigent pas de la même façon.

### Indice 3

Un bon changement est petit et vérifiable : quel fichier, quelle phrase, et comment tu verras
qu'il marche. Ce qu'un test ou un script peut repérer tout seul tient mieux qu'une phrase de plus
dans le skill.

## Bandeau

### Déroulement

Tu construis `{prefix}-retro` : tes corrections deviennent des changements de tes skills.

① Terminal 2 : construis `{prefix}-retro` avec skill-creator (📋)
② `/exit` puis `claude`
③ Sers-toi de ton usine sur du vrai travail ; corrige-la quand elle se trompe
④ Même session : `/{prefix}-retro`, choisis les changements à appliquer
⑤ Session neuve : relance le skill corrigé, puis 🏁 Terminer

📖 L'idée : le skill retro de Matt Pocock
https://github.com/mattpocock/skills/tree/main/skills/engineering/retro

### Brief

Objectif : ★ bonus, ton usine apprend de tes corrections.

- pas de gate ni d'étoile : essaie, garde ce qui te sert
- {prefix}-retro relit ta session et liste tes corrections
- une correction → le skill fautif → un changement proposé
- rien n'est appliqué avant ton choix
