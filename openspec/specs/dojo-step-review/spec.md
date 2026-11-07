# dojo-step-review Specification

## Purpose
Step 3 of the SDD Dojo: the participant builds `<p>-review`, which has the T1 change reviewed,
records the review in `review.md` and fixes what it finds, and the dojo checks the result with
gate 03 and rubric 03 (design §7, §8.2).

## Requirements

### Requirement: Review brief
The step 3 brief SHALL be in French and SHALL give the objective with its why, the contract (one
line per gate 03 check), the seed prompt with the prefix filled in, the ①–⑤ loop run on T1, and
a band section with the Déroulement (one sentence on what `<p>-review` does, then the lines ①–⑤)
and the Brief (one goal line, then the contract as `- ` lines).

#### Scenario: Brief for dp
- **WHEN** a participant with prefix `dp` reaches step 3
- **THEN** the brief asks for `dp-review`, ③ says to restart claude before `/dp-review T1`, and ④ names 🔄 Rejouer T1

### Requirement: Seed leaves the contract to the participant
The seed prompt SHALL only ask for a skill that reviews the T1 change and fixes what the review
finds. It SHALL NOT mention a subagent or another reviewer, the `review.md` format, scenario
verdicts, finding labels, passes, a loop, or commits.

#### Scenario: Seed-only factory
- **WHEN** a skill built from the seed prompt alone is run on T1
- **THEN** gate 03 fails

### Requirement: Contract limited to the first star
The contract SHALL cover only gate 03's checks. It SHALL NOT mention passes, a subagent, an
independent reviewer, a loop or its bound, or fixes traced in `review.md`.

#### Scenario: Pasted Brief
- **WHEN** the participant pastes the seed prompt and the band Brief as is, then runs the skill on T1
- **THEN** gate 03 passes and the step scores ⭐

### Requirement: notes.md never required
Step 3 SHALL NOT require `notes.md`: no gate 03 check, rubric 03 question, hint or contract line
depends on it. The reference reviewer SHALL read it only when it exists.

#### Scenario: Change folder without notes.md
- **WHEN** `states/step-3` rescued for `dp` has its `notes.md` removed and committed
- **THEN** gate 03 returns PASS

### Requirement: Gate 03 skill
Gate 03 SHALL check that `.claude/skills/<p>-review/SKILL.md` has frontmatter with
`name: <p>-review` and a non-empty `description`. It SHALL NOT require an agent file.

#### Scenario: Review done inline
- **WHEN** the skill reviews the change itself, without any subagent, and `review.md` is valid
- **THEN** gate 03 passes

### Requirement: Gate 03 review record
Gate 03 SHALL require exactly one `.sdd/changes/t1-*` folder with a `review.md`. When it has
`## Pass <n>` blocks, numbered from 1, each block is a review; otherwise the whole file is one
review. Each review SHALL give every `spec-delta.md` scenario title verbatim with `OK` or `KO`,
and under `### Findings` either findings labelled `[CRIT]` or `[IMPT]` that cite an existing
file, or `No findings.`; a `[CRIT]` SHALL come with a `KO`.

#### Scenario: Single review without pass headings
- **WHEN** `review.md` has the verdict table and `### Findings` with `No findings.`, without any `## Pass` heading
- **THEN** the review checks pass

#### Scenario: Scenario missing
- **WHEN** a review in `review.md` has no verdict for « Unknown environment returns 404 »
- **THEN** its review check fails and names that scenario

#### Scenario: Finding citing a missing file
- **WHEN** a finding cites `.sdd/changes/t1-x/notes.md` and that file does not exist
- **THEN** the review check fails and quotes the start of the finding

### Requirement: Gate 03 code still green and committed
Gate 03 SHALL require `npm test` green with the template's `test` script and no skipped or todo
test, the hidden T1 acceptance suite green, `review.md` tracked by git, at least one commit after
the review base, and a clean working tree, where ignored files and `*.mine/` folders never count.
It SHALL NOT check how the loop ended.

#### Scenario: Review not committed
- **WHEN** the skill wrote `review.md` but did not commit it
- **THEN** the clean check fails and names `review.md`

#### Scenario: A fix breaks the endpoint
- **WHEN** a review fix makes `?limit=0` return 200
- **THEN** the acceptance check fails and names the failing acceptance test, never its code

### Requirement: Same review definition as the reference checker
The review record checks of gate 03 and of the reference state checker SHALL come from one shared
implementation, and the reference state of step 3, with its skill and agent installed under a
prefix, SHALL pass gate 03.

#### Scenario: Rescued step 3
- **WHEN** step 3 is rescued for prefix `dp`
- **THEN** gate 03 on the sandbox returns PASS

### Requirement: Review base frozen before the brief
Before step 3's brief, the dojo SHALL show the command that commits the implemented state and
SHALL run it only on confirmation. The commit message is `dojo: implement T1`, committed as the
prefix, empty when the tree is clean. Gate 03 counts commits from that commit, or from the
newest `dojo: plan T1` commit when there is none.

#### Scenario: Step 2 just passed
- **WHEN** the participant chooses ➡️ Étape suivante after gate 02
- **THEN** the band shows the commit command with ✅ Vas-y, and nothing is committed before it

### Requirement: Replay the review
While step 3 is current and its base is frozen, 🔄 Rejouer T1 SHALL show what it will reset, then,
on confirmation, restore tracked and untracked files to the review base. It SHALL keep the
factory and `*.mine/` folders.

#### Scenario: Improved review skill
- **WHEN** the participant edited `dp-review` and confirms 🔄 Rejouer T1
- **THEN** `review.md` is gone, `src/` and `tests/` match `dojo: implement T1`, and the edited skill is unchanged

### Requirement: Améliorer texts
The step file SHALL have an `## Améliorer` section. The ⭐⭐ text SHALL ask for an independent
reviewer (a subagent given only the change folder's path, judging without fixing) and say why:
a review often runs in the very session that implemented the code, whose author is badly placed
to review it. The ⭐⭐⭐ text SHALL ask for a traceable, bounded loop, and nothing of the
participant's own. The band SHALL show them only after a PASS, and only on the ⭐ Améliorer
screen.

#### Scenario: First PASS
- **WHEN** gate 03 passes with ⭐
- **THEN** the result panel shows no Améliorer text, and ⭐ Améliorer shows the ⭐⭐ text with its why, then the ⭐⭐⭐ text

### Requirement: Rubric 03 quality
Rubric 03's `## Qualité` SHALL award ⭐⭐ from the skill's text (and the agent's, when there is
one), each point with a quote: the review is done by a subagent the skill launches; that subagent
receives only the change folder's path, nothing of the conversation or the skill's reasoning; and
it judges without fixing.

#### Scenario: Inline review
- **WHEN** the skill reviews the code itself, in its own context
- **THEN** the judge answers no and the step stays at ⭐

#### Scenario: Reviewer briefed with the diff and the skill's notes
- **WHEN** the skill launches a subagent but passes it its summary of the changes and what to look at
- **THEN** the judge answers no

### Requirement: Rubric 03 traceable loop
Rubric 03's `## Touche perso` SHALL award the third star to a traceable loop quoted from the
skill, with three parts: each finding followed by its fix or why it is not fixed; a new review by
a new subagent after the fixes; at most 3 passes. It SHALL NOT require a review criterion of the
participant's own, nor that they asked for the loop themselves (author's decision, 2026-11-03).
Without the three parts, no touch.

#### Scenario: Loop without a bound
- **WHEN** the skill re-reviews after each fix « until clean », with no bound
- **THEN** the judge returns no touch

#### Scenario: Loop pasted from the Améliorer text
- **WHEN** the participant pasted the ⭐⭐ and ⭐⭐⭐ texts and the skill has the three parts of the loop
- **THEN** the judge quotes the loop as the touch and the step scores ⭐⭐⭐

### Requirement: Three hints
Step 3 SHALL have three hints of increasing precision that lead to ⭐: compare the contract with
the seed, then describe the run (write `review.md` in the Brief's format, fix, run the tests,
commit), then a near-literal set of rules. No hint SHALL contain a full skill, a subagent, a loop or
`notes.md`.

#### Scenario: Third hint
- **WHEN** the participant asks for a third hint
- **THEN** it lists the missing rules in one paragraph and says to press 🔄 Rejouer T1, restart claude and rerun `/<p>-review T1`

### Requirement: Boucle vertueuse achievement
The dojo SHALL award 🔁 Boucle vertueuse when gate 03 passes and the T1 `review.md` has at least
two `## Pass` blocks.

#### Scenario: Single review
- **WHEN** gate 03 passes with one review
- **THEN** 🔁 Boucle vertueuse is not awarded

#### Scenario: Two passes
- **WHEN** gate 03 passes with a pass 1 that has a finding and a clean pass 2
- **THEN** the result panel shows 🔁 Boucle vertueuse as a new achievement

### Requirement: Step 3 evals
Step 3 SHALL have an eval input (base: step 2 rescued and frozen as `dojo: implement T1`, ticket
T1) and one broken copy of `states/step-3` per gate 03 check, each
expected to fail that check. The improve-level skill SHALL also run on a sandbox where the test of
one scenario was removed, and SHALL report that scenario and end with a test for it.

#### Scenario: Broken copies
- **WHEN** the broken evals run on step 3
- **THEN** every mutation makes gate 03 fail with its expected check id, without any model call

#### Scenario: Defect found
- **WHEN** the `defect-found` variant runs
- **THEN** `review.md` has a `KO` or a finding for the scenario whose test was removed, and `tests/` has a test for it again
