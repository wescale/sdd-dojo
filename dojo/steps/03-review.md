---
step: 3
title: Review
belt: 🟢
minutes: 15
ticket: T1
skill: review
freeze: true
---

## Objectif

Crée le skill `{prefix}-review` : il relit le changement {ticket}, plan et code, consigne ce
qu'il trouve dans `review.md`, puis corrige. Pourquoi un skill plutôt que « relis {ticket} » dans
le chat ? Il juge le code contre chaque scénario du plan, laisse une trace écrite que l'archive
de l'étape 4 relira, et finit sur des tests verts et un historique propre. Le dojo a commité ton
code (« dojo: implement {ticket} ») : c'est la base de la revue, et 🔄 Rejouer {ticket} y revient.

## Contrat

- `.claude/skills/{prefix}-review/SKILL.md` a un frontmatter avec `name: {prefix}-review` et une `description`
- un seul dossier `.sdd/changes/t1-<slug>/`, avec un `review.md`
- `review.md` reprend chaque scénario de `spec-delta.md`, son titre mot pour mot, avec le verdict `OK` ou `KO`
- sous un titre `### Findings`, chaque constat commence par `[CRIT]` (un scénario non tenu, avec un `KO`) ou `[IMPT]` et cite un fichier qui existe (`fichier:ligne`) ; sans constat, la ligne `No findings.`
- après les corrections, `npm test` est vert, sans test sauté (`skip`, `todo`), avec le script `test` du template
- la suite d'acceptation cachée de {ticket} est verte
- `review.md` est commité, et au moins un commit suit « dojo: implement {ticket} »
- `git status` est propre (ton usine, `.claude/`, est ignorée par git)

## Prompt

```text
Utilise skill-creator pour créer un skill nommé "{prefix}-review".
À partir d'un id de ticket (par ex. {ticket}), il relit le changement
.sdd/changes/<id>-<slug>/ et son code, puis corrige ce qu'il trouve.
Ne le lance pas : je le lancerai moi-même dans une session neuve.

<Mes ajouts : remplace cette ligne par le contrat>
```

## À faire

① Terminal 2, dans `sandbox/` : une session `claude` neuve (`/exit` puis `claude` si besoin).
② Colle ce message. ⚠ Il ne suffit pas : remplace sa dernière ligne par ce que le contrat exige
   et que le message ne dit pas. Réponds à skill-creator.
③ Teste-le dans une session neuve : quitte claude (`/exit`), relance `claude`, puis
   `/{prefix}-review {ticket}`. Un skill tout neuf n'apparaît qu'au démarrage de claude.
④ Relis `review.md` : les constats sont-ils vrais ? utiles ? Les corrections te vont ?
   Sinon, améliore le skill avec skill-creator, appuie sur 🔄 Rejouer {ticket} ici (la revue et
   ses corrections partent, ton skill reste), puis refais ③.
⑤ Reviens ici et choisis « J'ai terminé ».

## Indices

### Indice 1

Relis le contrat ligne par ligne et cherche, pour chacune, la phrase du message qui la couvre.
Le message dit seulement « relit le changement et corrige » : le fichier `review.md`, un verdict
`OK`/`KO` par scénario, les constats `[CRIT]`/`[IMPT]` avec `fichier:ligne` sous
`### Findings`, les tests verts après les corrections et le commit, rien de tout ça n'y est.

### Indice 2

Décris dans le skill comment se déroule une exécution : lire `spec-delta.md`, `tasks.md` et le
code du changement ; écrire `review.md` au format du contrat, un verdict par scénario puis les
constats ; corriger chaque constat ; finir par `npm test`, `git add -A`, un commit, et vérifier
que `git status --short` n'affiche plus rien.

### Indice 3

Demande à skill-creator d'ajouter au skill : « Écris `review.md` dans le dossier du changement.
Pour chaque scénario de `spec-delta.md`, une ligne `| <titre exact> | OK |` ou `KO`. Puis
`### Findings` : un constat par ligne, `- [CRIT]` si un scénario n'est pas tenu (son verdict est
alors `KO`) ou `- [IMPT]` sinon, avec `fichier:ligne` d'un fichier qui existe ; sans constat,
écris `No findings.`. Corrige ensuite chaque constat, avec un test. À la fin, `npm test` doit
être vert, sans test sauté. Puis `git add -A`, `git commit -m "review(<id>): <slug>"`, et
vérifie que `git status --short` n'affiche rien. » Puis 🔄 Rejouer {ticket} ici, relance claude
et `/{prefix}-review {ticket}`.

## Bandeau

### Déroulement

Tu construis `{prefix}-review` : il relit le changement {ticket}, note ses constats dans `review.md`, puis corrige.

① Terminal 2, dans `sandbox/` : une session `claude` neuve
② Colle le prompt (📋) et complète-le avec le contrat (📖 Brief)
③ Session neuve : `/exit`, `claude`, puis `/{prefix}-review {ticket}`
④ Relis `review.md` : les constats sont-ils vrais ? utiles ? Sinon, améliore le skill, 🔄 Rejouer {ticket}, puis refais ③
⑤ Reviens ici : ✅ Vérifier

### Brief

Objectif : `{prefix}-review` relit {ticket}, consigne et corrige.

- `SKILL.md` : `name: {prefix}-review` et une `description`
- `review.md` dans le dossier du plan, avec ses constats
- chaque scénario de `spec-delta.md`, mot pour mot : `OK` ou `KO`
- `### Findings` : `[CRIT]` ou `[IMPT]`, avec `fichier:ligne`
- un `[CRIT]` va avec le `KO` du scénario qu'il casse
- sans constat, la ligne `No findings.`
- après les corrections, `npm test` et la suite cachée verts
- tout est commité, `git status` propre

## Améliorer

### ⭐⭐

Une revue se lance souvent dans la session même qui vient d'implémenter : celui qui relit est alors celui qui a écrit le code, le plus mal placé pour le faire, car il lit ce qu'il croit avoir écrit. Pour ⭐⭐, ton skill fait relire par un subagent indépendant : il ne reçoit que le chemin du dossier, rien de ce que ton skill sait, et il juge sans corriger.

### ⭐⭐⭐

Pour ⭐⭐⭐, fais-en une boucle : sous chaque constat de `review.md`, sa correction (et le test qui la prouve) ou pourquoi pas ; puis un nouveau subagent relit, 3 passes au plus.
