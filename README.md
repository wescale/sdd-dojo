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
