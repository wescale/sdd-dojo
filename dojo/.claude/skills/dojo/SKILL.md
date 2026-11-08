---
name: dojo
description: The SDD Dojo conductor - refreshes the dojo band above the prompt, runs the two flows that need agents - the gate (/dojo gate) and the rescue comparison (/dojo compare) - and the facilitator's read-only safety net (/dojo check, /dojo doctor). Use when the participant types /dojo, when a band button runs /dojo gate or /dojo compare, or when the facilitator types /dojo check or /dojo doctor.
---

# /dojo — the SDD Dojo conductor

The dojo's screens and menus are drawn by the band above the prompt, from what the dojo tool
writes. You never print a screen, never offer a menu and never ask a question dialog. You only run
the entry below that matches the arguments, then say at most one short line in French (« tu »).

The rules of `CLAUDE.md` in this folder apply (the sandbox is the participant's work, the solution
policy, questions). A deterministic tool owns every screen and every score: **you never compute
stars, belts, hints or achievements, and never edit `.dojo/`.** Give every Bash call a short
description. Run commands from this folder, exactly as written (they are allowed without a prompt):

```
npx tsx tools/dojo.ts <command>
```

An error comes back as one line of JSON, `{"error": "…"}`: say it in one sentence, nothing else.

## `/dojo` (no argument)

Run `npx tsx tools/dojo.ts panel`. The band redraws on the participant's current screen. Say only:

« 🥋 Le dojo est dans le bandeau au-dessus du prompt. »

## `/dojo gate`

1. Run `npx tsx tools/dojo.ts context --gate`. If it returns an error (a bonus step is not
   checked, a finished journey…), say it in one sentence and stop: dispatch nothing.
2. Dispatch the `dojo-gate` agent with the prompt « Gate the current step. » (it reads its input
   from the tool and saves its result there). Do not comment on its reply.
3. Run `npx tsx tools/dojo.ts record-gate` (no input: it reads what the agent saved, re-runs the
   gate script and trusts it over the agent). It writes the result panel the band shows.
4. Say only « ⚖ Résultat dans le bandeau. », or the error in one sentence.

## `/dojo compare`

Dispatch `dojo-tutor` with « Compare la version du participant gardée dans `mineDir` avec la
référence installée au même chemin relatif dans le sandbox. » (it reads the paths from the tool).
Relay its answer as is: that is the only text you write.

## `/dojo check`

For the facilitator. Dispatch `dojo-facilitator` with « Mode check. ». Relay its answer as is:
that is the only text you write. Do not run `panel`: the band keeps its screen.

## `/dojo doctor`

For the facilitator. Dispatch `dojo-facilitator` with « Mode doctor. ». Relay its answer as is:
that is the only text you write. Do not run `panel`: the band keeps its screen.
