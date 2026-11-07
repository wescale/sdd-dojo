# catalog-backlog Specification

## Purpose

The two workshop tickets (T1 for steps 1 to 4, T2 for step 5) in the sandbox backlog. They are
written like real tickets in French and calibrated for what each workshop step exercises.

## Requirements

### Requirement: Ticket format
Each ticket SHALL be a Markdown file `backlog/T<n>.md` written in French, with a title, a short
business context, and a list of acceptance criteria. Code identifiers, paths and field names stay
in English. Tickets SHALL describe needs, not implementation steps.

#### Scenario: Ticket readable on its own
- **WHEN** a participant opens `backlog/T1.md`
- **THEN** it contains a title, context and acceptance criteria in French, and names no source file to modify

### Requirement: T1 states its edge cases explicitly
T1 SHALL ask for `GET /environments/:env/deploys`, which returns that environment's deploys
newest first, as a JSON array. The ticket SHALL explicitly state:
- `?limit=` defaults to 10;
- `limit` must be an integer from 1 to 50, otherwise 400;
- an unknown environment returns 404;
- errors use the app's standard error body.

#### Scenario: Every tested behavior is in the ticket
- **WHEN** the T1 acceptance suite asserts a behavior
- **THEN** that behavior is stated in `backlog/T1.md` or is an existing app convention (error body, environment list)

### Requirement: T2 hides its consumer
T2 SHALL ask to rename `currentVersion` to `version` in `GET /services` and to add
`lastDeployedAt`. It SHALL be written as a routine, low-risk change and SHALL NOT mention the
release-notes script, scripts in general, or any downstream consumer.

#### Scenario: Landmine not given away
- **WHEN** T2 is read
- **THEN** it contains no mention of `release-notes`, `scripts/`, or consumers of `GET /services`

### Requirement: Realistic seed data
The bundled seed SHALL contain at least 4 services and enough deploys across all three
environments that at least one environment has more than 10 deploys. All `deployedAt` values
SHALL be distinct.

#### Scenario: Default limit observable on seed
- **WHEN** a participant calls the T1 endpoint without `limit` on the busiest environment of the seed
- **THEN** exactly 10 deploys are returned while more exist

### Requirement: Two tickets
The sandbox backlog SHALL hold exactly two tickets, `backlog/T1.md` (steps 1 to 4) and
`backlog/T2.md` (step 5). No ticket SHALL exist that no step uses.

#### Scenario: Backlog of a fresh sandbox
- **WHEN** a participant lists `backlog/` right after setup
- **THEN** it holds `T1.md` and `T2.md` only
