# Spec Delta

## MODIFIED Requirements

### Requirement: One component per factory role
The reference factory SHALL provide `ref-plan`, `ref-implement`, `ref-review` and `ref-archive`
as skills (`SKILL.md` with `name` and `description` frontmatter), and `ref-reviewer` and
`ref-blindspot` as subagents. Every skill and agent SHALL pin `model: opus`. There SHALL be no
reference component for the bonus step.

#### Scenario: Valid frontmatter
- **WHEN** any reference `SKILL.md` or agent file is parsed
- **THEN** its frontmatter has `name` equal to its folder or file name, a non-empty `description`, and `model: opus`

#### Scenario: No auto or retro reference
- **WHEN** `dojo/solutions/skills/` is listed
- **THEN** it holds `ref-plan`, `ref-implement`, `ref-review` and `ref-archive` only

### Requirement: Rescue manifest
`dojo/solutions/` SHALL include a manifest that lists, for each step 1–5, the components to
install (source path and target path relative to the sandbox, with the `ref-` prefix) and the
snapshot to apply.

#### Scenario: Step 5 rescue
- **WHEN** the manifest entry for step 5 is read
- **THEN** it installs `ref-blindspot` and the step-5 `ref-plan`, and points to `states/step-5/`

#### Scenario: No step 6 entry
- **WHEN** the manifest is read
- **THEN** it has entries for steps 1 to 5 only

## REMOVED Requirements

### Requirement: Auto pipeline
**Reason**: `ref-auto` was the boss's reference; the boss is dropped (2026-11-06).
**Migration**: None for participants. The wrap-up demo of the real factory still shows a chained
pipeline.

### Requirement: Auto pipeline phases in its own context
**Reason**: Removed with `ref-auto`.
**Migration**: None.
