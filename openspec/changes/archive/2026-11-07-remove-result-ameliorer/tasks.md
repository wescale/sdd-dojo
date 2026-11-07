# Tasks

## 1. Result screen

- [x] 1.1 In `dojo/tools/screens.ts` `gateResultScreen`, drop the next-star `## Améliorer` lines; keep `ameliorerFrom` for `improveScreen`. Verify: `cd dojo && npx tsc --noEmit`
- [x] 1.2 In `dojo/tools/screens.test.ts`, assert that the step 2 results after ⭐ and ⭐⭐ contain neither the ⭐⭐ nor the ⭐⭐⭐ text, and that ⭐ Améliorer still shows them (⭐⭐ then ⭐⭐⭐ after ⭐, ⭐⭐⭐ alone after ⭐⭐). Verify: `cd dojo && npx vitest run tools/screens.test.ts`

## 2. Check

- [x] 2.1 Run the whole dojo suite (no eval re-run: band only). Verify: `cd dojo && npm test`
- [x] 2.2 Validate the change. Verify: `openspec validate remove-result-ameliorer`

## Workflow follow-up

- Archive the change once the author accepts it.
