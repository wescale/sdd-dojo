# Tasks

## 1. Facilitator agent

- [x] 1.1 Write `dojo/.claude/agents/dojo-facilitator.md` (Opus, Read/Grep/Glob/Bash, read-only): input, what it may read and never read, the « Mode check » recipe and output of design D3, the « Mode doctor » reading order, known blocks and output of D4, French, ≤ 20 lines, addressed to the facilitator; verify with `head -5 dojo/.claude/agents/dojo-facilitator.md` (frontmatter `name`, `model: opus`)

## 2. Conductor entries

- [x] 2.1 Add `## /dojo check` and `## /dojo doctor` to `dojo/.claude/skills/dojo/SKILL.md` (dispatch `dojo-facilitator` with « Mode check. » / « Mode doctor. », relay as is, no `panel` call), and update the skill's `description` to name them; update `dojo/tools/skill.test.ts` (« has exactly three entries » becomes five: `/dojo`, `/dojo gate`, `/dojo compare`, `/dojo check`, `/dojo doctor`); verify with `cd dojo && npm test`
- [x] 2.2 Add one bullet naming `/dojo check` and `/dojo doctor` under « Pendant l'atelier » in `dojo/facilitator/notes.md`, and a line for both in `dojo/tools/README.md` (tree: `agents/dojo-facilitator.md`); verify the notes still have five parts with `grep -c '^## ' dojo/facilitator/notes.md` (prints 5)

## 3. Run on a real journey

- [x] 3.1 `/dojo check` on the author's own journey (`dojo/.dojo/` and sessions): answer starts with « ✅ cohérent », band unchanged; then on a copy of `progress.json` with one more step set to passed ⭐⭐⭐ (restore after): answer « ⚠️ à vérifier » naming that step
- [x] 3.2 `/dojo doctor` on the same journey, and once on a sandbox with an uncommitted change on a gate step: answer explains the block and gives numbered actions with T1/T2/band, and `git -C sandbox status` is the same before and after
- [x] 3.3 Author reads both answers and signs off (wording, length); then `openspec validate add-safety-net --strict`

## Workflow follow-up

- Commit on a branch `add-safety-net`, archive the change, fast-forward main and push after the author's go.
