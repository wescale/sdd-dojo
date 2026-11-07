# Proposal

## Why

After a PASS below ⭐⭐⭐, the gate result (the band's Déroulement tab) shows the checks, the
judge, then the step's `## Améliorer` text for the next star, word for word the text that
⭐ Améliorer opens. Under the judge's ✗ lines and tip it reads as a second set of orders and
confuses the participant (author's feedback, 2026-11-07). The text belongs to ⭐ Améliorer only
(design §5.2, the band; §7, the star loop).

## What Changes

- The gate result screen no longer shows any `## Améliorer` text, at any step (02, 03, 04, 05)
  and at any star. The ⭐ Améliorer button and its screen are unchanged: they still show the
  ⭐⭐ then ⭐⭐⭐ texts, or the ⭐⭐⭐ text alone after ⭐⭐.
- Kept on the result: checks, stars and belt, the judge's ✗ / 👍 / 💡 lines, achievements, the
  « 🔄 Rejouer T1 » retry line, and step 1's generic nudge at ⭐⭐ (« Ton skill fait le job… »),
  which is not an Améliorer text.
- Band-only: the step files, gates, rubrics and evals are untouched, so no eval re-run.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `dojo-conductor`: the Gate result screen requirement drops the next-star Améliorer text.
- `dojo-step-implement`: the Améliorer texts requirement shows them in ⭐ Améliorer only.
- `dojo-step-review`: the Améliorer texts requirement shows them in ⭐ Améliorer only.

## Impact

- `dojo/tools/screens.ts` (`gateResultScreen`), `dojo/tools/screens.test.ts` (step 2 result
  expectations). The demo snapshot and the band fixtures hold no Améliorer text (checked).
- No gate, rubric, step file or eval change.
