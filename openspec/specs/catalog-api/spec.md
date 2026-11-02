# catalog-api Specification

## Purpose

Baseline HTTP behavior of the Catalog sandbox app: a small service catalog and deploy registry
that participants extend through the workshop tickets.

## Requirements

### Requirement: Self-contained setup
A fresh copy of the template SHALL install and pass its whole test suite using only
`npm install && npm test`, with no database, container, network service or environment variable.

#### Scenario: Fresh copy is green
- **WHEN** the template is copied to an empty folder and `npm install && npm test` is run
- **THEN** every test passes and the command exits 0

### Requirement: List services
`GET /services` SHALL return 200 with a JSON array of all services. Each service has `id`,
`name`, `team` and `currentVersion`.

#### Scenario: Services listed
- **WHEN** a client calls `GET /services`
- **THEN** the response is 200 with an array containing every seeded service and its `currentVersion`

### Requirement: Get one service
`GET /services/:id` SHALL return 200 with the service, or 404 with the standard error body when
the id is unknown.

#### Scenario: Known service
- **WHEN** a client calls `GET /services/billing-api` and that service exists
- **THEN** the response is 200 with that service's fields

#### Scenario: Unknown service
- **WHEN** a client calls `GET /services/does-not-exist`
- **THEN** the response is 404 with body `{ "error": { "code": "not_found", "message": <string> } }`

### Requirement: Standard error body
Every 4xx response SHALL have the body `{ "error": { "code": <string>, "message": <string> } }`.
The code is `not_found` for 404 and `invalid_request` for 400.

#### Scenario: Validation error shape
- **WHEN** a request fails validation
- **THEN** the response is 400 with `error.code` equal to `invalid_request` and a non-empty `error.message`

### Requirement: Known environments
The app SHALL recognise exactly the environments `dev`, `staging` and `production`, compared
case-sensitively, and reject any other environment value it receives.

#### Scenario: Unknown environment rejected on deploy
- **WHEN** a client records a deploy with environment `qa`
- **THEN** the response is 400 with `error.code` `invalid_request`

### Requirement: Record a deploy
`POST /deploys` with `serviceId`, `environment` and a semver `version` SHALL store a deploy with a
generated `id` and a `deployedAt` ISO-8601 timestamp, and return it with status 201.

#### Scenario: Deploy recorded
- **WHEN** a client posts a valid deploy for an existing service
- **THEN** the response is 201 with the stored deploy, and `GET /deploys/:id` returns it

#### Scenario: Deploy for unknown service
- **WHEN** a client posts a deploy whose `serviceId` does not exist
- **THEN** the response is 404 with `error.code` `not_found`

#### Scenario: Invalid version
- **WHEN** a client posts a deploy whose `version` is not `MAJOR.MINOR.PATCH`
- **THEN** the response is 400 with `error.code` `invalid_request`

### Requirement: Production deploy updates current version
A production deploy SHALL set the service's `currentVersion` to the deployed version. A production
deploy with a version lower than the current one SHALL be rejected with 400.

#### Scenario: Production deploy bumps version
- **WHEN** `billing-api` is at `1.4.0` and a production deploy of `1.5.0` is recorded
- **THEN** `GET /services/billing-api` returns `currentVersion` `1.5.0`

#### Scenario: Downgrade rejected
- **WHEN** `billing-api` is at `1.4.0` and a production deploy of `1.3.9` is posted
- **THEN** the response is 400 and `currentVersion` stays `1.4.0`

#### Scenario: Non-production deploy leaves version unchanged
- **WHEN** a staging deploy of `2.0.0` is recorded for `billing-api`
- **THEN** `currentVersion` is unchanged

### Requirement: Isolated app instances
Each app instance SHALL own its own store, initialised from the bundled seed or from a seed
passed by the caller. Writes to one instance SHALL never be visible in another.

#### Scenario: Caller-provided seed
- **WHEN** an app is built with a custom seed of one service and no deploys
- **THEN** `GET /services` on that app returns exactly that one service

#### Scenario: No shared state
- **WHEN** a deploy is recorded on one app instance
- **THEN** a newly built instance does not contain it

### Requirement: Coverage command
The template SHALL provide `npm run test:coverage`, which runs the whole test suite with code
coverage and prints a per-file summary, using only installed dev dependencies. The `test` script
SHALL stay `vitest run`.

#### Scenario: Coverage on a fresh copy
- **WHEN** `npm ci && npm run test:coverage` runs in a fresh copy of the template
- **THEN** every test passes, a line and branch coverage table per source file is printed, and the command exits 0
