# ticket-acceptance Specification

## Purpose

Hidden acceptance suites for T1 and T3. They give the implement (step 2) and boss gates an
objective, reproducible verdict on a participant's sandbox, independent of the participant's own
tests.

## Requirements

### Requirement: Hidden from the sandbox
The acceptance suites SHALL live under `dojo/gates/acceptance/`, outside the sandbox template, and
SHALL never be copied into a participant's sandbox.

#### Scenario: Not in the template
- **WHEN** the sandbox template is copied to create a sandbox
- **THEN** the sandbox contains no acceptance-suite file

### Requirement: Runs against any sandbox path
Each suite SHALL run with one command that takes the sandbox path as input. It SHALL exercise the
participant's app only over HTTP, through the app factory exported by `src/app.ts`, and report
a machine-readable pass/fail result.

#### Scenario: Run against a sandbox
- **WHEN** the T1 suite is run with the path of a sandbox that implements T1
- **THEN** it builds the participant's app, runs its checks over HTTP, and exits 0

#### Scenario: Missing sandbox
- **WHEN** the suite is run with a path that has no `src/app.ts`
- **THEN** it exits non-zero with a message naming the missing file

### Requirement: Independent of participant data
Each suite SHALL build the app with its own seed, so participant edits to the bundled seed
cannot change the verdict.

#### Scenario: Seed edited by participant
- **WHEN** the participant has changed `seed.json` in their sandbox
- **THEN** the suite's verdict is the same as with the original seed

### Requirement: Fair assertions
A suite SHALL assert only behavior stated in its ticket or established by the baseline app or by
an earlier ticket (T1 for T3). It SHALL NOT depend on response fields, ordering or messages the
ticket leaves open.

#### Scenario: Error message wording free
- **WHEN** a participant's 404 uses a different `error.message` text
- **THEN** the suite still passes as long as status and `error.code` match

### Requirement: T1 coverage
The T1 suite SHALL check that:
- deploys are filtered by environment and sorted newest first;
- the default limit is 10;
- an explicit valid limit is honoured, including the bounds 1 and 50;
- `limit` values 0, 51, non-integer and non-numeric are rejected with 400;
- an unknown environment gets 404;
- a known environment with no deploys returns 200 with an empty array.

#### Scenario: Limit above maximum
- **WHEN** the suite calls `GET /environments/production/deploys?limit=51`
- **THEN** it expects 400 with `error.code` `invalid_request`

#### Scenario: Unknown environment
- **WHEN** the suite calls `GET /environments/qa/deploys`
- **THEN** it expects 404 with `error.code` `not_found`

### Requirement: T3 coverage
The T3 suite SHALL check:
- the inclusive `from`/`to` filter, with either bound optional;
- 400 on an invalid date or `from` after `to`;
- 404 with the standard body for an unknown service;
- that sort order, default limit, limit bounds and limit validation match T1.

#### Scenario: Consistency with T1
- **WHEN** the suite calls `GET /services/billing-api/deploys` without `limit` on a seed with 12 matching deploys
- **THEN** it expects exactly 10 deploys, newest first

#### Scenario: Inverted range
- **WHEN** `from` is later than `to`
- **THEN** it expects 400 with `error.code` `invalid_request`

### Requirement: Suites are self-verified
The repository SHALL include reference patches for T1 and T3 and a self-test command that shows:
- each suite fails on the pristine template;
- each suite passes once the reference patches are applied;
- each suite fails on at least two deliberately wrong variants (e.g. oldest-first sort, limit
  clamped instead of rejected).

#### Scenario: Pristine template fails
- **WHEN** the self-test runs the T1 suite on an unmodified template copy
- **THEN** the suite fails, and the self-test counts that as expected

#### Scenario: Wrong variant caught
- **WHEN** the self-test runs the T1 suite on a reference copy changed to clamp `limit=51` to 50
- **THEN** the suite fails, and the self-test counts that as expected
