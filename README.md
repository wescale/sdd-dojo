# SDD Dojo : forge ta propre usine agentique

Un atelier où tu construis, dans Claude Code, ta propre petite usine de Spec-Driven Development :
plan → implement → review en boucle → archive. Un guide interactif, le dojo, t'accompagne étape
par étape et valide chacune, depuis un bandeau au-dessus du prompt de Claude Code.

![Le début du parcours, en accéléré](docs/images/dojo.gif)

*Le début du parcours, en accéléré : l'installation, l'étape 1, le skill construit avec
skill-creator, puis le gate et ses deux étoiles.*

## Démarrer

```bash
git clone https://github.com/wescale/sdd-dojo.git
cd sdd-dojo
```

Deux façons de jouer, au choix : sur ta machine, ou dans un conteneur Docker. Le dojo est le
même ; seule la façon d'ouvrir un terminal change.

Compte environ 2h dans deux terminaux, avec des subagents à chaque gate : un abonnement Pro
peut atteindre sa limite d'usage en route.

### Sur ta machine

Prérequis :

- **Node.js 20.19+ ou 22.12+** (24 conseillé, voir `.nvmrc`) et **git**
- **Claude Code 2.1.316 ou plus** (`claude --version`, et `claude update` si besoin), avec un
  abonnement **Teams**, **Pro** ou **Max**, réglé sur le modèle **Opus**
- **un terminal** d'au moins **80 colonnes** de large : le dojo vit dans le terminal, l'app de
  bureau Claude n'est pas prise en charge
- le plugin **skill-creator**. Pour l'installer, dans une session `claude` :
  `/plugin install skill-creator@claude-plugins-official`
- un accès réseau, pour `npm ci`

Depuis la racine du clone :

```bash
cd dojo
npm ci
claude
```

Pas de bandeau ? Vérifie ta version de Claude Code (ci-dessus) et que tu as lancé `claude` depuis
le dossier `dojo/`.

### Avec Docker

Le dojo tourne dans un conteneur, avec une version de Claude Code figée. Tes skills perso, ton
`CLAUDE.md` global et tes serveurs MCP n'y sont pas chargés.

Prérequis : **Docker**, un abonnement Claude **Teams**, **Pro** ou **Max**, un terminal d'au
moins 80 colonnes. Ni Node ni Claude Code à installer.

Depuis la racine du clone :

```bash
docker compose up -d                   # la première fois, construit l'image (quelques minutes)
docker compose exec -u node dojo bash  # un terminal dans le conteneur
cd dojo && claude
```

Chaque terminal du dojo est un shell dans le conteneur, ouvert depuis la racine du clone avec
`docker compose exec -u node dojo bash`. Les commandes que donne le bandeau (`cd sandbox &&
claude`, `/exit` puis `claude`…) y marchent ensuite telles quelles.

Au premier lancement, connecte-toi : Claude Code affiche une adresse à ouvrir dans ton
navigateur, puis te demande le code obtenu.

Si 📋 Copier ne colle rien chez toi, ouvre 📋 Voir le prompt et sélectionne le texte.

Pas de bandeau ? Vérifie que tu as lancé `claude` depuis le dossier `dojo/` du conteneur.

Ce que le conteneur partage avec ta machine :

- Seulement le dossier `sandbox/` du clone : tu y retrouves tes skills, ton plan, ton code et
  leur historique git, à ton nom. Le reste (la progression du dojo, ton login, skill-creator)
  vit dans des volumes Docker.
- Les plugins que ton organisation distribue arrivent avec ton login, comme sur ta machine.
- Le conteneur est lancé avec `seccomp:unconfined` et `systempaths=unconfined` : c'est ce qui
  permet au garde-fou du dojo (le sandbox Bash de Claude Code) de fonctionner. Il reste non
  privilégié et ne voit de ta machine que `sandbox/`.

Arrêter et reprendre :

```bash
docker compose down     # arrête le conteneur ; progression et login sont gardés
docker compose up -d    # reprend où tu en étais
```

### Dans les deux cas

Le dojo apparaît dans un bandeau au-dessus du prompt : rien à taper, ses boutons te guident pour
tout le reste, installation comprise. Une question ? Tape-la dans le prompt. `/dojo` réaffiche
le bandeau à tout moment.

![Le dojo à l'étape 2 : le bandeau dans le terminal 1, skill-creator dans le terminal 2](docs/images/dojo-implement.png)

*À gauche, le terminal 1 : le bandeau du dojo, ici à l'étape 2. À droite, le terminal 2 : tu y
construis tes skills avec skill-creator.*

Dans `dojo/`, Claude Code s'ouvre en plein écran : c'est ce qui permet de cliquer les boutons du
bandeau. Tu préfères sans ? Lance `CLAUDE_CODE_NO_FLICKER=0 claude`, puis utilise le clavier
(ctrl+x tab, puis la lettre du bouton).

## Bloqué ?

- **Pas de bandeau** : vérifie ta version de Claude Code (sur ta machine), que tu as lancé
  `claude` depuis le dossier `dojo/`, puis tape `/dojo`.
- **L'installation échoue** : le bandeau dit quoi corriger pour chaque ✗. Corrige, puis
  🔁 revérifie.
- **Limite d'usage atteinte** : ta progression est gardée. Reprends quand la limite revient :
  `claude` dans `dojo/`, et le bandeau repart où tu en étais.
- **Une étape ne passe pas** : 🤔 un indice (gratuit), 🛟 Sauve-moi (la solution de référence,
  ⭐ fixe), ou une question tapée dans le prompt du terminal 1.
- **Tout recommencer** : voir « Recommencer de zéro » ci-dessous.

## Recommencer de zéro

Quitte `claude` (dans les deux terminaux), puis, depuis `dojo/` (en Docker : dans un shell du
conteneur) :

```bash
npm run reset            # montre ce qui sera vidé
npm run reset -- --yes   # vide ton sandbox et la progression du dojo
claude                   # le dojo repart de l'accueil
```

Le dossier `sandbox/` n'est pas supprimé : il est vidé, seul `.gitkeep` y reste. En Docker,
`docker compose down -v` efface en plus ton login et la config du conteneur.

Tu passes d'un mode à l'autre ? Fais d'abord un reset : le sandbox garde des traces du mode où
il a été installé.
