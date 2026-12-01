---
step: 0
kind: setup
title: Installation
belt: ⚪
minutes: 8
---

## Bienvenue

 ███████╗██████╗ ██████╗     ██████╗  ██████╗      ██╗ ██████╗
 ██╔════╝██╔══██╗██╔══██╗    ██╔══██╗██╔═══██╗     ██║██╔═══██╗
 ███████╗██║  ██║██║  ██║    ██║  ██║██║   ██║     ██║██║   ██║
 ╚════██║██║  ██║██║  ██║    ██║  ██║██║   ██║██   ██║██║   ██║
 ███████║██████╔╝██████╔╝    ██████╔╝╚██████╔╝╚█████╔╝╚██████╔╝
 ╚══════╝╚═════╝ ╚═════╝     ╚═════╝  ╚═════╝  ╚════╝  ╚═════╝

 🥋 Bienvenue au dojo ! En 1h30, tu forges TA propre usine SDD :
    des skills Claude Code qui planifient un ticket, l'implémentent,
    le relisent en boucle et l'archivent, avec des fichiers sur
    disque comme contrat entre chaque étape.

 ⚠ Le dojo est réglé et testé sur Opus. Dans tes deux terminaux,
   garde le modèle Opus (/model si besoin).

 🔍 Pour les étoiles, le juge lit aussi ce que tu tapes dans tes
    sessions Claude Code du terminal 2 (le dossier sandbox).

## Installation

 Voici ce que je vais faire, rien de plus.

## Vue d'ensemble

 🗺 Ton usine, étape par étape

   ticket ─► 🟡 plan ─► 🟠 implement ─► 🟢 review ⟲ ─► 🔵 archive
             (T1)        (T1)            (T1)           (T1)
   puis 🟤 tu l'améliores (T2), et ★ en bonus, ta retro.

 🖥 Deux terminaux

   ┌─ Terminal 1 : DOJO ──────┐   ┌─ Terminal 2 : TRAVAIL ───┐
   │ cd dojo && claude        │   │ cd sandbox && claude     │
   │ /dojo : consignes, gates │   │ skill-creator construit  │
   │ indices, progression     │   │ tes skills, tu les lances│
   └──────────────────────────┘   └──────────────────────────┘
   {shell-line}

 🔁 À chaque étape, la même boucle

   ① CONSIGNE   je te montre l'objectif, le contrat, le prompt
   ② CONSTRUIS  terminal 2 : colle le prompt, complète-le avec
                le contrat et ta touche perso, réponds à
                skill-creator
   ③ LANCE      relance claude (/exit puis claude), puis
                /<préfixe>-<étape> <ticket>
   ④ RELIS      c'est ce que TU voulais ? Sinon, retour en ②
   ⑤ VALIDE     reviens ici : « J'ai terminé »

## Comment ça marche

 🧭 Aucune commande à retenir : je te propose toujours la suite.
    Tu travailles dans le terminal 2, puis tu reviens ici.

 ⭐ Un gate réussi = ⭐. Un travail soigné = ⭐⭐. Une règle à TOI
    dans ton skill = ⭐⭐⭐. Chaque étape réussie te donne une ceinture.

 🤔 Bloqué ? Demande un indice (gratuit), ou 🛟 Sauve-moi : j'installe
    la solution de référence et tu continues (⭐ fixe).

 💬 Une question ? Tape-la dans le prompt.

## Bandeau

### Bienvenue

🥋 Bienvenue au dojo ! En 1h30, tu forges TA propre usine SDD :
   des skills Claude Code qui planifient un ticket, l'implémentent,
   le relisent et l'archivent, avec des fichiers comme contrat.

⚠ Le dojo est réglé sur Opus : garde Opus dans tes deux terminaux.

🔍 Pour les étoiles, le juge lit aussi ce que tu tapes dans tes
   sessions Claude Code du terminal 2 (le dossier sandbox).

### Pourquoi le SDD

📄 Vibe coding : ton intention ne vit que dans le chat. Au premier
   /clear, ou quand le contexte se compacte, elle disparaît.

📁 SDD : elle vit dans des fichiers (plan, spec, tâches, revue).
   Chaque étape les relit, dans une session neuve, et la revue
   compare le code à ce qui était écrit.

🔧 OpenSpec ou spec-kit le font très bien, sans magie : des skills,
   des subagents et des fichiers Markdown. Ici, tu forges le tien.

### Tes skills

💡 « Skills are how I like to work.
    Not teaching the agent anything new. »

   Claude sait déjà planifier, coder, relire. Un skill capture TA
   façon de faire : ce que tu attends d'un plan, ce que tu vérifies
   dans une revue, l'ordre dans lequel tu avances.

🧱 Une usine, ce sont quelques briques simples :
   skill         une étape, faite à ta façon
   subagent      un contexte isolé, un regard neuf
   références    tes conventions, exemples, checklists
   fichiers      la mémoire entre les sessions, le contrat
   garde-fous    hooks, permissions, gates : ce qui ne passe pas

🤔 À chaque étape, demande-toi : moi, comment je travaille ?

### skill-creator

🛠 Tes skills, tu ne les écris pas à la main : skill-creator,
   le skill d'Anthropic qui écrit des skills, le fait avec toi.

   ① il t'interroge : l'intention, les cas, ce qu'il doit produire
   ② il écrit le SKILL.md
   ③ tu lances le skill dans une session neuve, tu juges le
     résultat, il corrige

🎯 Ton travail n'est pas d'écrire le prompt parfait : c'est de
   savoir ce que tu veux, et de juger le résultat.

### Vue d'ensemble

🗺 Ton usine transforme un ticket en changement livré :

   🟡 plan ─► 🟠 implement ─► 🟢 review ⟲ ─► 🔵 archive

🖥 Terminal 1 (ici) : le dojo, ses consignes et ses boutons.
   Terminal 2 : {shell}`cd sandbox && claude`, là où tu construis.

🔁 À chaque étape : consigne, construis, lance, relis, valide.

### Comment ça marche

🧭 Rien à retenir : la suite est toujours un bouton du bandeau.

⭐ Les étoiles d'une étape :
   ⭐     — ton skill respecte le contrat : le gate passe
   ⭐⭐   — il est soigné, au-delà du contrat
   ⭐⭐⭐ — il porte une règle qui vient de TOI

🤔 Bloqué ? Un indice (gratuit), ou 🛟 Sauve-moi (⭐ fixe).

❓ Une question ? Tape-la dans le prompt.

### L'app et les tickets

👀 Il n'est pas indispensable de comprendre l'app en détail :
   tu peux passer cet écran.

📦 Catalog : une petite API Express en TypeScript, le catalogue des
   services et le registre de leurs déploiements (dev → production).

🎫 Les tickets, dans backlog/ de ton sandbox :
   T1  lister les déploiements d'un environnement   étapes 1 à 4
   T2  harmoniser le format de GET /services        étape 5
