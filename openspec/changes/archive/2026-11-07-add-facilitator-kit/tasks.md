# Tasks

Commands run from the repo root. Before editing: `ListAgents` and `git status` (parallel
sessions), then branch `add-facilitator-kit` from `main`. No evals, no judge run, no state
rebuild: nothing the dojo runs changes.

## 1. Intro deck

- [x] 1.1 Create the private Claude slides deck (Slides type, title « SDD Dojo — intro ») and upload `dojo/facilitator/slides/assets/terminals.png`, `wescale-logo-white.png` and `wescale-background.png` to its asset store; keep the deck URL and the assets' `/_blob/` URLs. Validate: `Artifact list` with `scope: "assets"` on the deck shows the screenshot
- [x] 1.2 Write `dojo/facilitator/slides/project/deck.json` (title, `order` of D3's eight ids, `sections`, the Open Sans face, `createdOnFiles`, `lists`) and the eight `project/slides/<id>.html` from D3 in the WeScale charter (D2), each with its French `<aside>` notes. Validate: `python3 -c "import json;d=json.load(open('dojo/facilitator/slides/project/deck.json'));assert d['order']==['cover','sdd','factory','thesis','anatomy','skill-creator','how','terminals']" && test $(ls dojo/facilitator/slides/project/slides | wc -l) -eq 8 && ! grep -rln -i 'ref-plan\|rubric\|Indice' dojo/facilitator/slides`
- [x] 1.3 Publish the files to the deck with `root: dojo/facilitator/slides`. Validate: `Artifact read` of the deck's `project/deck.json` returns the eight ids in order

## 2. Facilitator notes

- [x] 2.1 Write `dojo/facilitator/notes.md` from D4: five headings (Déroulé, Les slides with the deck's URL, Avant la session, Pendant l'atelier, Clôture), French, about one page, no dry-run. Validate: `test $(grep -c '^## ' dojo/facilitator/notes.md) -eq 5 && grep -q 'claude.ai' dojo/facilitator/notes.md && ! grep -qi 'dry' dojo/facilitator/notes.md && test $(wc -l < dojo/facilitator/notes.md) -le 60`

## 3. Design doc

- [x] 3.1 Update the design doc per D5: §2 intro on Claude slides, §4 `facilitator/` = `slides/` and `notes.md`, §9 without the dry-run, §11 deck and notes only (dry-run dropped 2026-11-07), §13 the two mitigations, §14 without « Final full run ». Validate: `! grep -n -i 'excalidraw\|dry-run\|full run' docs/superpowers/specs/2026-10-04-sdd-dojo-design.md`

## 4. Hand-off to the author

- [x] 4.1 The author pages through the deck on claude.ai (slides and notes) and reads `notes.md`; iterate (edits made on claude.ai are read back into `dojo/facilitator/slides/` before committing), then commit with the sign-off in the message. Validate: `git log -1 --format=%B | grep -qi 'sign-off'`

## Workflow follow-up

- Archive `add-facilitator-kit`, fast-forward `main`, push when the author asks.
