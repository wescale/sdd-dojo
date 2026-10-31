# SDD Dojo : forge ta propre usine agentique

Un atelier où tu construis, dans Claude Code, ta propre petite usine de Spec-Driven Development :
plan → implement → review en boucle → archive. Un guide interactif, `/dojo`, t'accompagne étape
par étape et valide chacune.

## Prérequis

- **Node.js ≥ 20** et **git**
- **Claude Code** avec un abonnement **Teams**, réglé sur le modèle **Opus**
- le plugin **skill-creator**. Pour l'installer, dans une session `claude` :
  `/plugin install skill-creator@claude-plugins-official`
- un accès réseau, pour `npm ci`

## Démarrer

```bash
cd dojo
npm ci
claude
```

Puis, dans Claude Code, tape `/dojo`. Le dojo te guide pour tout le reste, installation comprise.

## Recommencer de zéro

Supprime le dossier `sandbox/` à la racine du dépôt, puis tape `/dojo` : le dojo le recrée.
