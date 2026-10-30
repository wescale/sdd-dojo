# T3 — spec delta

Domain: deploys

### Scenario: Service history lists every environment, newest first
- WHEN `GET /services/billing-api/deploys?limit=50`
- THEN status is `200` and the ids are, in order, `dep-025, dep-023, dep-020, dep-019, dep-015, dep-011, dep-008, dep-003, dep-002, dep-001`
- AND each item equals the body of `GET /deploys/<id>` for that id

### Scenario: from and to filter the service history inclusively
- WHEN `GET /services/billing-api/deploys?from=2026-02-03T13:15:00Z&to=2026-04-10T13:50:00Z`
- THEN status is `200` and the ids are, in order, `dep-020, dep-019, dep-015, dep-011, dep-008`

### Scenario: Date-only bounds cover whole days
- WHEN `GET /services/billing-api/deploys?from=2026-02-01&to=2026-04-01`
- THEN status is `200` and the ids are, in order, `dep-015, dep-011, dep-008`
- WHEN `GET /services/billing-api/deploys?from=2026-04-08&to=2026-04-10`
- THEN status is `200` and the ids are, in order, `dep-020, dep-019`
- AND `dep-020` (`2026-04-10T13:50:00Z`) is included because a date-only `to` ends at `2026-04-10T23:59:59.999Z`

### Scenario: from after to compares effective instants
- WHEN `GET /services/billing-api/deploys?from=2026-04-10T12:00:00Z&to=2026-04-10`
- THEN status is `200` and the ids are `dep-020`

### Scenario: Only from gives no upper bound
- WHEN `GET /services/billing-api/deploys?from=2026-04-01`
- THEN status is `200` and the ids are, in order, `dep-025, dep-023, dep-020, dep-019`

### Scenario: Only to gives no lower bound
- WHEN `GET /services/billing-api/deploys?to=2026-01-08T14:00:00Z`
- THEN status is `200` and the ids are, in order, `dep-003, dep-002, dep-001`

### Scenario: from equal to to returns the deploy at that instant
- WHEN `GET /services/billing-api/deploys?from=2026-04-10T13:50:00Z&to=2026-04-10T13:50:00Z`
- THEN status is `200` and the ids are `dep-020`

### Scenario: Bounds compare instants, not strings
- WHEN `GET /services/billing-api/deploys?from=2026-04-10T13:50:00.000Z&to=2026-04-10T13:50:00.000Z`
- THEN status is `200` and the ids are `dep-020`
- WHEN `GET /services/billing-api/deploys?from=2026-04-10T15:50:00%2B02:00&to=2026-04-10T15:50:00%2B02:00`
- THEN status is `200` and the ids are `dep-020`

### Scenario: Service history orders by deployedAt instant, not store order
- GIVEN a caller seed whose `billing-api` deploys are, in array order, `dep-a` at `2026-03-01T12:00:00.500Z`, `dep-b` at `2026-03-01T12:00:00Z`, `dep-c` at `2026-03-01T11:00:00.000Z`, `dep-d` at `2026-03-01T13:00:00Z`
- WHEN `GET /services/billing-api/deploys?from=2026-03-01T11:00:00Z&to=2026-03-01T12:00:00.500Z`
- THEN status is `200` and the ids are, in order, `dep-a, dep-b, dep-c`

### Scenario: Default limit returns the 10 most recent deploys of the service
- GIVEN a caller seed with 11 `billing-api` deploys `dep-a01` … `dep-a11` at `2026-03-01` … `2026-03-11` (`T00:00:00Z`)
- WHEN `GET /services/billing-api/deploys`
- THEN status is `200` and the ids are `dep-a11` down to `dep-a02` (10 items)

### Scenario: limit caps the filtered service history
- WHEN `GET /services/billing-api/deploys?from=2026-02-01&limit=3`
- THEN status is `200` and the ids are, in order, `dep-025, dep-023, dep-020`

### Scenario: Invalid limit on the service history is refused
- WHEN `GET /services/billing-api/deploys?limit=<value>` for each value `0`, `51`, `03`, `abc`, and `3&limit=4`
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "limit must be an integer between 1 and 50" } }`

### Scenario: Invalid dates are refused
- WHEN `GET /services/billing-api/deploys?from=<value>` for each raw value `2026-02-30`, `2026-3-1`, `March%201%202026`, `2026-03-01T00:00:00` (no offset), `abc`, the empty value, and `2026-03-01&from=2026-03-02`
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "from must be an ISO-8601 date" } }`
- WHEN `GET /services/billing-api/deploys?to=abc`
- THEN status is `400` and the message is `to must be an ISO-8601 date`

### Scenario: from after to is refused
- WHEN `GET /services/billing-api/deploys?from=2026-03-15&to=2026-03-01`
- THEN status is `400`
- AND the body is `{ "error": { "code": "invalid_request", "message": "from must not be after to" } }`

### Scenario: Unknown service returns 404
- WHEN `GET /services/ghost/deploys`
- THEN status is `404`
- AND the body is `{ "error": { "code": "not_found", "message": "Service \"ghost\" not found" } }`

### Scenario: Service id is matched case-sensitively
- WHEN `GET /services/Billing-API/deploys`
- THEN status is `404`
- AND the body is `{ "error": { "code": "not_found", "message": "Service \"Billing-API\" not found" } }`

### Scenario: Deploys at the same instant list the most recently recorded first
- GIVEN the clock fixed, `POST /deploys` records `billing-api` deploy A on `dev`, then deploy B on `staging`, both with the same `deployedAt`
- WHEN `GET /services/billing-api/deploys?limit=2`
- THEN status is `200` and the ids are, in order, B, A

### Scenario: Unknown service wins over an invalid limit
- WHEN `GET /services/ghost/deploys?limit=0`
- THEN status is `404` and `error.code` is `not_found`

### Scenario: Unknown service wins over an invalid date
- WHEN `GET /services/ghost/deploys?from=not-a-date`
- THEN status is `404` and `error.code` is `not_found`

### Scenario: Known service without deploys in range returns an empty array
- WHEN `GET /services/billing-api/deploys?from=2026-05-01`
- THEN status is `200` and the body is `[]`
