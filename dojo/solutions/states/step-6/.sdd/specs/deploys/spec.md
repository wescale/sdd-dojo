# deploys

Behaviour of the deploys area, built from archived changes.

## Scenarios

### Scenario: Default listing returns the 10 most recent deploys of the environment
Source: T1

- WHEN `GET /environments/production/deploys`
- THEN status is `200` and the body is a JSON array of 10 deploys
- AND the ids are, in order, `dep-020, dep-018, dep-016, dep-015, dep-014, dep-013, dep-011, dep-010, dep-008, dep-007`
- AND each item equals the body of `GET /deploys/<id>` for that id (`id`, `serviceId`, `environment`, `version`, `deployedAt`)

### Scenario: Only deploys of the requested environment are returned
Source: T1

- WHEN `GET /environments/staging/deploys?limit=50`
- THEN status is `200` and every item has `environment: "staging"`
- AND the ids are, in order, `dep-025, dep-022, dep-019, dep-017, dep-012, dep-004, dep-002`

### Scenario: limit caps the number of deploys
Source: T1

- WHEN `GET /environments/production/deploys?limit=3`
- THEN status is `200` and the ids are, in order, `dep-020, dep-018, dep-016`

### Scenario: limit bounds 1 and 50 are accepted
Source: T1

- WHEN `GET /environments/production/deploys?limit=1`
- THEN status is `200` and the ids are `dep-020`
- WHEN `GET /environments/production/deploys?limit=50`
- THEN status is `200` and the body holds all 13 production deploys, newest first

### Scenario: Out-of-range or non-integer limit is refused
Source: T1

- WHEN `GET /environments/production/deploys?limit=<value>` for each value `0`, `51`, `-1`, `2.5`, `abc`
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "limit must be an integer between 1 and 50" } }`

### Scenario: Non-canonical integer forms of limit are refused
Source: T1

- WHEN `GET /environments/production/deploys?limit=<value>` for each raw query value `03`, `%2B3` (`+3`), `3.0`, `%203` (` 3`) and the empty value (`?limit=`)
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "limit must be an integer between 1 and 50" } }`

### Scenario: Repeated limit parameter is refused
Source: T1

- WHEN `GET /environments/production/deploys?limit=3&limit=4`
- THEN status is `400` and `error.code` is `invalid_request`

### Scenario: Unknown environment returns 404
Source: T1

- WHEN `GET /environments/qa/deploys`
- THEN status is `404`
- AND the body is `{ "error": { "code": "not_found", "message": "Environment \"qa\" not found" } }`

### Scenario: Environment name is case-sensitive
Source: T1

- WHEN `GET /environments/Production/deploys`
- THEN status is `404` and `error.code` is `not_found`

### Scenario: Unknown environment wins over an invalid limit
Source: T1

- WHEN `GET /environments/qa/deploys?limit=0`
- THEN status is `404`
- AND the body is `{ "error": { "code": "not_found", "message": "Environment \"qa\" not found" } }`

### Scenario: Known environment without deploys returns an empty array
Source: T1

- GIVEN an app built with a seed whose deploys are all in `production`
- WHEN `GET /environments/dev/deploys`
- THEN status is `200` and the body is `[]`

### Scenario: Newly recorded deploy appears first
Source: T1

- GIVEN the clock is `2026-05-01T12:00:00.000Z` and `POST /deploys` records `billing-api` `1.6.0` to `staging`
- WHEN `GET /environments/staging/deploys?limit=2`
- THEN the first item is the new deploy (`deployedAt: "2026-05-01T12:00:00.000Z"`), the second is `dep-025`

### Scenario: Deploys with the same deployedAt are listed most recently recorded first
Source: T1

- GIVEN the clock is fixed at `2026-05-01T12:00:00.000Z` and two `POST /deploys` to `dev` return ids A then B
- WHEN `GET /environments/dev/deploys?limit=2`
- THEN the ids are, in order, B, A

### Scenario: Service history lists every environment, newest first
Source: T3

- WHEN `GET /services/billing-api/deploys?limit=50`
- THEN status is `200` and the ids are, in order, `dep-025, dep-023, dep-020, dep-019, dep-015, dep-011, dep-008, dep-003, dep-002, dep-001`
- AND each item equals the body of `GET /deploys/<id>` for that id

### Scenario: from and to filter the service history inclusively
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-02-03T13:15:00Z&to=2026-04-10T13:50:00Z`
- THEN status is `200` and the ids are, in order, `dep-020, dep-019, dep-015, dep-011, dep-008`

### Scenario: Date-only bounds cover whole days
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-02-01&to=2026-04-01`
- THEN status is `200` and the ids are, in order, `dep-015, dep-011, dep-008`
- WHEN `GET /services/billing-api/deploys?from=2026-04-08&to=2026-04-10`
- THEN status is `200` and the ids are, in order, `dep-020, dep-019`
- AND `dep-020` (`2026-04-10T13:50:00Z`) is included because a date-only `to` ends at `2026-04-10T23:59:59.999Z`

### Scenario: from after to compares effective instants
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-04-10T12:00:00Z&to=2026-04-10`
- THEN status is `200` and the ids are `dep-020`

### Scenario: Only from gives no upper bound
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-04-01`
- THEN status is `200` and the ids are, in order, `dep-025, dep-023, dep-020, dep-019`

### Scenario: Only to gives no lower bound
Source: T3

- WHEN `GET /services/billing-api/deploys?to=2026-01-08T14:00:00Z`
- THEN status is `200` and the ids are, in order, `dep-003, dep-002, dep-001`

### Scenario: from equal to to returns the deploy at that instant
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-04-10T13:50:00Z&to=2026-04-10T13:50:00Z`
- THEN status is `200` and the ids are `dep-020`

### Scenario: Bounds compare instants, not strings
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-04-10T13:50:00.000Z&to=2026-04-10T13:50:00.000Z`
- THEN status is `200` and the ids are `dep-020`
- WHEN `GET /services/billing-api/deploys?from=2026-04-10T15:50:00%2B02:00&to=2026-04-10T15:50:00%2B02:00`
- THEN status is `200` and the ids are `dep-020`

### Scenario: Service history orders by deployedAt instant, not store order
Source: T3

- GIVEN a caller seed whose `billing-api` deploys are, in array order, `dep-a` at `2026-03-01T12:00:00.500Z`, `dep-b` at `2026-03-01T12:00:00Z`, `dep-c` at `2026-03-01T11:00:00.000Z`, `dep-d` at `2026-03-01T13:00:00Z`
- WHEN `GET /services/billing-api/deploys?from=2026-03-01T11:00:00Z&to=2026-03-01T12:00:00.500Z`
- THEN status is `200` and the ids are, in order, `dep-a, dep-b, dep-c`

### Scenario: Default limit returns the 10 most recent deploys of the service
Source: T3

- GIVEN a caller seed with 11 `billing-api` deploys `dep-a01` … `dep-a11` at `2026-03-01` … `2026-03-11` (`T00:00:00Z`)
- WHEN `GET /services/billing-api/deploys`
- THEN status is `200` and the ids are `dep-a11` down to `dep-a02` (10 items)

### Scenario: limit caps the filtered service history
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-02-01&limit=3`
- THEN status is `200` and the ids are, in order, `dep-025, dep-023, dep-020`

### Scenario: Invalid limit on the service history is refused
Source: T3

- WHEN `GET /services/billing-api/deploys?limit=<value>` for each value `0`, `51`, `03`, `abc`, and `3&limit=4`
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "limit must be an integer between 1 and 50" } }`

### Scenario: Invalid dates are refused
Source: T3

- WHEN `GET /services/billing-api/deploys?from=<value>` for each raw value `2026-02-30`, `2026-3-1`, `March%201%202026`, `2026-03-01T00:00:00` (no offset), `abc`, the empty value, and `2026-03-01&from=2026-03-02`
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "from must be an ISO-8601 date" } }`
- WHEN `GET /services/billing-api/deploys?to=abc`
- THEN status is `400` and the message is `to must be an ISO-8601 date`

### Scenario: from after to is refused
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-03-15&to=2026-03-01`
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "from must not be after to" } }`

### Scenario: Unknown service returns 404
Source: T3

- WHEN `GET /services/ghost/deploys`
- THEN status is `404`
- AND the body is `{ "error": { "code": "not_found", "message": "Service \"ghost\" not found" } }`

### Scenario: Service id is matched case-sensitively
Source: T3

- WHEN `GET /services/Billing-API/deploys`
- THEN status is `404`
- AND the body is `{ "error": { "code": "not_found", "message": "Service \"Billing-API\" not found" } }`

### Scenario: Deploys at the same instant list the most recently recorded first
Source: T3

- GIVEN the clock fixed, `POST /deploys` records `billing-api` deploy A on `dev`, then deploy B on `staging`, both with the same `deployedAt`
- WHEN `GET /services/billing-api/deploys?limit=2`
- THEN status is `200` and the ids are, in order, B, A

### Scenario: Unknown service wins over an invalid limit
Source: T3

- WHEN `GET /services/ghost/deploys?limit=0`
- THEN status is `404` and `error.code` is `not_found`

### Scenario: Unknown service wins over an invalid date
Source: T3

- WHEN `GET /services/ghost/deploys?from=not-a-date`
- THEN status is `404` and `error.code` is `not_found`

### Scenario: Known service without deploys in range returns an empty array
Source: T3

- WHEN `GET /services/billing-api/deploys?from=2026-05-01`
- THEN status is `200` and the body is `[]`
