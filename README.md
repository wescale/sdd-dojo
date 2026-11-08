# SDD Dojo : forge ta propre usine agentique

Un atelier où tu construis, dans Claude Code, ta propre petite usine de Spec-Driven Development :
plan → implement → review en boucle → archive. Un guide interactif, le dojo, t'accompagne étape
par étape et valide chacune, depuis un bandeau au-dessus du prompt de Claude Code.

## Prérequis

- **Node.js ≥ 20** et **git**
- **Claude Code 2.1.316 ou plus** (`claude --version`, et `claude update` si besoin), avec un
  abonnement **Teams**, réglé sur le modèle **Opus**
- **un terminal** d'au moins **80 colonnes** de large : le dojo vit dans le terminal, l'app de
  bureau Claude n'est pas prise en charge
- le plugin **skill-creator**. Pour l'installer, dans une session `claude` :
  `/plugin install skill-creator@claude-plugins-official`
- un accès réseau, pour `npm ci`

## Démarrer

```bash
cd dojo
npm ci
claude
```

Le dojo apparaît dans un bandeau au-dessus du prompt : rien à taper, ses boutons te guident pour
tout le reste, installation comprise. Une question ? Tape-la dans le prompt.

Dans `dojo/`, Claude Code s'ouvre en plein écran : c'est ce qui permet de cliquer les boutons du
bandeau. Tu préfères sans ? Lance `CLAUDE_CODE_NO_FLICKER=0 claude`, puis utilise le clavier
(ctrl+x tab, puis la lettre du bouton).

Pas de bandeau ? Vérifie ta version de Claude Code (ci-dessus) et que tu as lancé `claude` depuis
le dossier `dojo/`. `/dojo` réaffiche le bandeau à tout moment.

## Recommencer de zéro

Quitte `claude`, puis, depuis `dojo/` :

```bash
npm run reset            # montre ce qui sera vidé
npm run reset -- --yes   # vide ton sandbox et la progression du dojo
claude                   # le dojo repart de l'accueil
```

Le dossier `sandbox/` n'est pas supprimé : il est vidé, seul `.gitkeep` y reste.

## Mode Docker (expérimental)

> ⚠️ **Expérimental, à tes risques et périls.** Le mode normal, c'est celui du dessus. Le mode
> Docker n'est pas suivi pendant l'atelier : si quelque chose coince, reviens au mode normal.

Le dojo tourne dans un conteneur, avec une version de Claude Code figée. Tes skills perso, ton
`CLAUDE.md` global et tes serveurs MCP n'y sont pas chargés.

### Prérequis

- **Docker** (testé avec Docker Desktop), un compte **Claude Teams**, un terminal d'au moins
  80 colonnes. Ni Node ni Claude Code à installer.
- **Linux** (moteur Docker natif) : ton utilisateur doit avoir l'uid 1000 (`id -u`), sinon le
  conteneur ne peut pas écrire dans `sandbox/`.

### Ce que le conteneur partage avec ta machine

- Seulement le dossier `sandbox/` du clone : tu y retrouves tes skills, ton plan, ton code et
  leur historique git. Le reste (la progression du dojo, ton login, skill-creator) vit dans des
  volumes Docker.
- Les plugins que ton organisation distribue arrivent avec ton login, comme en mode normal.
- Le conteneur est lancé avec `seccomp:unconfined` et `systempaths=unconfined` : c'est ce qui
  permet au garde-fou du dojo (le sandbox Bash de Claude Code) de fonctionner. Il reste non
  privilégié et ne voit de ta machine que `sandbox/`.

### Démarrer

Depuis la racine du clone :

```bash
cp .env.example .env    # facultatif : ton nom, pour que le dojo propose tes initiales
docker compose up -d    # la première fois, construit l'image (quelques minutes)
```

Terminal 1, le dojo :

```bash
docker compose exec dojo claude
```

Au premier lancement, connecte-toi : Claude Code affiche une adresse à ouvrir dans ton
navigateur, puis te demande le code obtenu.

Terminal 2, ton sandbox :

```bash
docker compose exec -w /workspace/sandbox dojo claude
```

Le bandeau donne les commandes du mode normal. En Docker, utilise celles-ci :

| Le bandeau dit | En mode Docker |
|---|---|
| `cd dojo && claude` | `docker compose exec dojo claude` |
| `cd sandbox && claude` | `docker compose exec -w /workspace/sandbox dojo claude` |
| `npm run reset -- --yes` | `docker compose exec dojo npm run reset -- --yes` |

📋 Copier fonctionne depuis le conteneur (testé sur macOS). Sinon, ouvre 📋 Voir le prompt et
sélectionne le texte.

### Arrêter, reprendre, recommencer

```bash
docker compose down     # arrête le conteneur ; progression et login sont gardés
docker compose up -d    # reprend où tu en étais
```

Pour recommencer de zéro, quitte `claude` dans les deux terminaux, puis :

```bash
docker compose exec dojo npm run reset -- --yes   # vide ton sandbox et la progression
docker compose down -v                            # en plus : efface ton login et la config
```

Tu passes d'un mode à l'autre ? Fais d'abord un reset : le sandbox garde des traces du mode où
il a été installé.
