---
step: 2
title: Implement
belt: 🟠
minutes: 20
ticket: T1
skill: implement
freeze: true
---

## Objectif

Crée le skill `{prefix}-implement` : il prend le plan de l'étape 1 et le réalise, tâche par
tâche, jusqu'au commit. Pourquoi un skill plutôt que « implémente {ticket} » dans le chat ? Il
suit le plan écrit, coche ce qui est fait et laisse un historique propre : la revue de l'étape 3
relira le diff et les cases. Le dojo a commité ton plan (« dojo: plan {ticket} ») : c'est le
point de départ, et 🔄 Rejouer {ticket} y revient.

## Contrat

- `.claude/skills/{prefix}-implement/SKILL.md` a un frontmatter avec `name: {prefix}-implement` et une `description`
- le plan est toujours là : un seul dossier `.sdd/changes/t1-<slug>/`
- toutes les cases de `tasks.md` sont cochées `- [x]`
- des fichiers de `tests/` sont ajoutés ou modifiés depuis le commit du plan
- `npm test` est vert, sans test sauté (`skip`, `todo`), avec le script `test` du template
- la suite d'acceptation cachée de {ticket} est verte
- au moins un commit suit le commit du plan
- `git status` est propre (ton usine, `.claude/`, est ignorée par git)

## Prompt

```text
Utilise skill-creator pour créer un skill nommé "{prefix}-implement".
À partir d'un id de ticket (par ex. {ticket}), il lit le plan
.sdd/changes/<id>-<slug>/ (proposal.md, spec-delta.md, tasks.md) et réalise
les tâches de tasks.md dans l'ordre.
Ne le lance pas : je le lancerai moi-même dans une session neuve.

<Mes ajouts : remplace cette ligne par le contrat>
```

## À faire

① Terminal 2, dans `sandbox/` : une session `claude` neuve (`/exit` puis `claude` si besoin).
② Colle ce message. ⚠ Il ne suffit pas : remplace sa dernière ligne par ce que le contrat exige
   et que le message ne dit pas. Réponds à skill-creator.
③ Teste-le dans une session neuve : quitte claude (`/exit`), relance `claude`, puis
   `/{prefix}-implement {ticket}`. Un skill tout neuf n'apparaît qu'au démarrage de claude.
④ Relis ce qu'il a fait (`git log`, `git show`) : c'est le code que TU voulais ?
   Sinon, améliore le skill avec skill-creator, appuie sur 🔄 Rejouer {ticket} ici (le code
   revient au plan, ton skill reste), puis refais ③.
⑤ Reviens ici et choisis « J'ai terminé ».

## Indices

### Indice 1

Relis le contrat ligne par ligne et cherche, pour chacune, la phrase du message qui la couvre.
Le message dit seulement « réalise les tâches dans l'ordre » : cocher les cases, écrire des
tests, faire passer `npm test`, commiter et laisser `git status` propre, rien de tout ça n'y est.

### Indice 2

Décris dans le skill comment se déroule une exécution : après chaque tâche, lancer sa commande
de validation et ne cocher la case que si elle passe ; écrire les tests avec le code qu'ils
couvrent ; finir par `npm test`, `git add -A`, un commit, et vérifier que `git status --short`
n'affiche plus rien.

### Indice 3

Demande à skill-creator d'ajouter au skill : « Pour chaque tâche de `tasks.md`, dans l'ordre :
fais-la, écris ou complète ses tests dans `tests/`, lance la commande de validation en fin de
ligne et corrige jusqu'à ce qu'elle passe, puis coche la case (`- [ ]` → `- [x]`). Ne coche
jamais une case dont la commande échoue. À la fin, lance `npm test` : il doit être vert, sans
test sauté. Puis `git add -A`, `git commit -m "feat(<id>): <slug>"`, et vérifie que
`git status --short` n'affiche rien. » Puis 🔄 Rejouer {ticket} ici, relance claude et
`/{prefix}-implement {ticket}`.

## Bandeau

### Déroulement

Tu construis `{prefix}-implement` : il réalise le plan de {ticket}, tâche par tâche, jusqu'au commit.

① Terminal 2, dans `sandbox/` : une session `claude` neuve
② Colle le prompt (📋) et complète-le avec le contrat (📖 Brief)
③ Session neuve : `/exit`, `claude`, puis `/{prefix}-implement {ticket}`
④ Relis le diff (`git show`) : c'est le code que TU voulais ? Sinon, améliore le skill, 🔄 Rejouer {ticket}, puis refais ③
⑤ Reviens ici : ✅ Vérifier

### Brief

Objectif : `{prefix}-implement` réalise le plan de {ticket} et le commite.

- `SKILL.md` : `name: {prefix}-implement` et une `description`
- toutes les cases de `tasks.md` cochées `- [x]`
- des tests ajoutés ou modifiés dans `tests/`
- `npm test` vert, et la suite d'acceptation cachée de {ticket} aussi
- au moins un commit après le plan, et `git status` propre

## Améliorer

### ⭐⭐

Ton skill fait le travail. Pour ⭐⭐, rends-le fiable :
- il s'arrête sans rien modifier tant que `proposal.md` a un point `[OPEN]`, et il liste les questions à trancher ;
- avant de commiter, il vérifie que chaque scénario de `spec-delta.md` a un test qui le couvre, et ajoute ceux qui manquent.

### ⭐⭐⭐

Pour ⭐⭐⭐, rends-le à toi :
- il écrit `notes.md` dans le dossier du plan, avec `## Deviations` : chaque écart au plan, et pourquoi ;
- il code comme TOI tu veux que le code soit écrit : une exigence à toi, précise, qui se voit dans le code qu'il produit ;
- cette exigence, dis-la toi-même à Claude dans le terminal 2 : une règle que skill-creator ajoute seul ne compte pas.
