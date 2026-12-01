# SDD Dojo : notes de l'animateur

Une page, à relire avant la session.

## Déroulé

- **0:00–0:10 · Intro** : les huit slides (ci-dessous), une minute chacune.
- **0:10–1:45 · Pratique** : étapes 0 à 5 et bonus, chacun à son rythme, guidé par le bandeau.
- **1:45–2:00 · Clôture** : démo d'une vraie usine, puis échange (voir Clôture).

## Les slides

<https://claude.ai/artifact/5dxLQ3VCQFg5hmdKtw62WP>

Le deck est privé : projette-le depuis claude.ai. Pour les participants, l'export PDF est dans
`sdd-dojo-intro.pdf`, à réexporter après chaque modif du deck. Les notes
de chaque slide disent quoi raconter ; la slide 7 reprend les textes longs de l'installation
(étoiles, ceintures, 🛟). Les sources sont dans `slides/` : une modif faite sur claude.ai est
relue dans `slides/` avant le commit.

## Avant la session

- **Teams** : chaque participant a un siège qui donne accès à Claude Code, et assez de quota
  pour 1h30 d'Opus (deux terminaux, des sous-agents à chaque gate).
- **Claude Code 2.1.316 ou plus** : c'est la version qui affiche le bandeau du dojo.
- **skill-creator installé** (`/plugin install skill-creator@claude-plugins-official`).
- **Opus** dans les deux terminaux ; le dojo n'est réglé et testé que sur Opus.
- Le repo à cloner : <https://github.com/wescale/sdd-dojo>
  (GitLab WeScale : vérifie que les participants y ont accès).
- Le README est envoyé à l'avance : Node.js ≥ 20, git, un terminal d'au moins 80 colonnes,
  `npm ci` déjà fait si le réseau de la salle est incertain.
- **Docker**, au choix : un participant qui ne veut installer ni Node ni Claude Code joue dans un
  conteneur (README, « Avec Docker »). `docker compose up -d` construit l'image en quelques
  minutes : à faire avant la session. Ses terminaux sont des shells dans le conteneur
  (`docker compose exec -u node dojo bash`), où les commandes du bandeau marchent telles quelles.

## Pendant l'atelier

- Après l'installation, trois écrans d'intro reprennent les idées du deck : ⏭ Passer l'intro,
  sur le premier, mène droit à la vue d'ensemble.
- Les étapes 2 (implement) et 3 (review) sont les plus longues : c'est là que les retards se
  creusent. Passe voir ceux qui y restent bien après les autres.
- 🛟 Sauve-moi installe la référence et garde tout le monde en mouvement (⭐ fixe) : propose-le
  sans gêne, mieux vaut finir la boucle que rester bloqué.
- Les questions se tapent dans le prompt du terminal 1 : le dojo répond sans donner la solution.
- Pas de bandeau ? Version de Claude Code (sauf en Docker, où elle est figée), et `claude`
  lancé depuis `dojo/`. `/dojo` le réaffiche.
- Filet de sécurité, à taper toi-même dans le terminal 1 du participant (rien n'est modifié, le
  bandeau ne bouge pas) : `/dojo check` dit si la progression colle aux traces (gates lancés,
  commits de sauvetage) ; `/dojo doctor` dit pourquoi il est bloqué et quoi faire, bouton ou
  commande. Accepte les demandes de permission (`grep`, `git`) : la lecture reste seule.
- Les rapides ont le bonus (la retro) : rien à faire de plus pour eux.

## Clôture

- **Démo live** de la vraie usine : implement automatique et boucle de revue, sur un vrai ticket.
- **Votre équipe** : qu'est-ce que vous changeriez dans votre usine pour l'utiliser lundi ?
  Deux ou trois réponses à voix haute.
- **Retours** : ce qui a marché, ce qui a coincé, à quelle étape.
