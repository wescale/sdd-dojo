# T1 — spec delta

Domain: deploys

Seed data (`src/store/seed.json`): 13 production deploys. Newest first, they are dep-020, dep-018,
dep-016, dep-015, dep-014, dep-013, dep-011, dep-010, dep-008, dep-007, dep-006, dep-005, dep-003.

### Scenario: Default listing returns the 10 most recent deploys of the environment

- WHEN `GET /environments/production/deploys`
- THEN status is `200` and the body is a JSON array of 10 deploys
- AND the ids are, in order, `dep-020, dep-018, dep-016, dep-015, dep-014, dep-013, dep-011, dep-010, dep-008, dep-007`
- AND each item equals the body of `GET /deploys/<id>` for that id (`id`, `serviceId`, `environment`, `version`, `deployedAt`)

### Scenario: Only deploys of the requested environment are returned

- WHEN `GET /environments/staging/deploys?limit=50`
- THEN status is `200` and every item has `environment: "staging"`
- AND the ids are, in order, `dep-025, dep-022, dep-019, dep-017, dep-012, dep-004, dep-002`

### Scenario: limit caps the number of deploys

- WHEN `GET /environments/production/deploys?limit=3`
- THEN status is `200` and the ids are, in order, `dep-020, dep-018, dep-016`

### Scenario: limit bounds 1 and 50 are accepted

- WHEN `GET /environments/production/deploys?limit=1`
- THEN status is `200` and the ids are `dep-020`
- WHEN `GET /environments/production/deploys?limit=50`
- THEN status is `200` and the body holds all 13 production deploys, newest first

### Scenario: Out-of-range or non-integer limit is refused

- WHEN `GET /environments/production/deploys?limit=<value>` for each value `0`, `51`, `-1`, `2.5`, `abc`
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "limit must be an integer between 1 and 50" } }`

### Scenario: Non-canonical integer forms of limit are refused

- WHEN `GET /environments/production/deploys?limit=<value>` for each raw query value `03`, `%2B3` (`+3`), `3.0`, `%203` (` 3`) and the empty value (`?limit=`)
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "limit must be an integer between 1 and 50" } }`

### Scenario: Repeated limit parameter is refused

- WHEN `GET /environments/production/deploys?limit=3&limit=4`
- THEN status is `400` and `error.code` is `invalid_request`

### Scenario: Unknown environment returns 404

- WHEN `GET /environments/qa/deploys`
- THEN status is `404`
- AND the body is `{ "error": { "code": "not_found", "message": "Environment \"qa\" not found" } }`

### Scenario: Environment name is case-sensitive

- WHEN `GET /environments/Production/deploys`
- THEN status is `404` and `error.code` is `not_found`

### Scenario: Unknown environment wins over an invalid limit

- WHEN `GET /environments/qa/deploys?limit=0`
- THEN status is `404`
- AND the body is `{ "error": { "code": "not_found", "message": "Environment \"qa\" not found" } }`

### Scenario: Known environment without deploys returns an empty array

- GIVEN an app built with a seed whose deploys are all in `production`
- WHEN `GET /environments/dev/deploys`
- THEN status is `200` and the body is `[]`

### Scenario: Newly recorded deploy appears first

- GIVEN the clock is `2026-05-01T12:00:00.000Z` and `POST /deploys` records `billing-api` `1.6.0` to `staging`
- WHEN `GET /environments/staging/deploys?limit=2`
- THEN the first item is the new deploy (`deployedAt: "2026-05-01T12:00:00.000Z"`), the second is `dep-025`

### Scenario: Deploys with the same deployedAt are listed most recently recorded first

- GIVEN the clock is fixed at `2026-05-01T12:00:00.000Z` and two `POST /deploys` to `dev` return ids A then B
- WHEN `GET /environments/dev/deploys?limit=2`
- THEN the ids are, in order, B, A
