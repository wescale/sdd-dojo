# catalog-backlog Specification

## Purpose

The three workshop tickets (T1–T3) in the sandbox backlog. They are written like real tickets in
French and calibrated for what each workshop step exercises.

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

### Requirement: T3 relies on established conventions
T3 SHALL ask for `GET /services/:id/deploys?from=&to=` with an inclusive ISO-8601 date-range
filter. It SHALL state the date validation rules (invalid date or `from` after `to` → 400). For
sort order, `limit` and errors, it SHALL point to the conventions already established for deploy
lists instead of restating them.

#### Scenario: Conventions referenced, not restated
- **WHEN** T3 is read
- **THEN** it states the date-range rules and refers to existing deploy-list conventions without giving the sort order or limit values

### Requirement: Realistic seed data
The bundled seed SHALL contain at least 4 services and enough deploys across all three
environments that at least one environment has more than 10 deploys. All `deployedAt` values
SHALL be distinct.

#### Scenario: Default limit observable on seed
- **WHEN** a participant calls the T1 endpoint without `limit` on the busiest environment of the seed
- **THEN** exactly 10 deploys are returned while more exist
