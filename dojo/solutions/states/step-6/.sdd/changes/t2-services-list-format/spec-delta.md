# T2 — spec delta

Domain: services

### Scenario: Service list exposes version and lastDeployedAt
- WHEN `GET /services` on the bundled seed
- THEN status is `200` and the body is a JSON array of 5 services
- AND it contains exactly `{ "id": "billing-api", "name": "Billing API", "team": "payments", "version": "1.4.0", "lastDeployedAt": "2026-04-23T09:55:00Z" }`
- AND no item has a `currentVersion` key

### Scenario: lastDeployedAt is the most recent deploy of the service
- WHEN `GET /services` on the bundled seed
- THEN `lastDeployedAt` per service is: `billing-api` `2026-04-23T09:55:00Z` (dep-025), `checkout-web` `2026-04-16T10:45:00Z` (dep-022), `auth-service` `2026-04-14T16:05:00Z` (dep-021), `inventory-worker` `2026-04-22T14:10:00Z` (dep-024), `notification-service` `2026-03-04T09:30:00Z` (dep-013)
- AND `version` per service is the former `currentVersion`: `1.4.0`, `2.1.1`, `1.0.0`, `3.3.0`, `0.4.1`

### Scenario: lastDeployedAt counts every environment
- WHEN `GET /services` on the bundled seed
- THEN `billing-api` has `version: "1.4.0"` (production dep-020, `2026-04-10T13:50:00Z`) and `lastDeployedAt: "2026-04-23T09:55:00Z"` (staging dep-025)

### Scenario: Service never deployed has lastDeployedAt null
- GIVEN an app built with seed `{ services: [{ id: "solo", name: "Solo", team: "core", currentVersion: "0.1.0" }], deploys: [] }`
- WHEN `GET /services`
- THEN status is `200` and the body is exactly `[{ "id": "solo", "name": "Solo", "team": "core", "version": "0.1.0", "lastDeployedAt": null }]`

### Scenario: A new non-production deploy updates lastDeployedAt only
- GIVEN the clock is `2026-05-01T12:00:00.000Z` and `POST /deploys` records `billing-api` `2.0.0` to `staging`
- WHEN `GET /services`
- THEN `billing-api` has `version: "1.4.0"` and `lastDeployedAt: "2026-05-01T12:00:00.000Z"`

### Scenario: A new production deploy updates version and lastDeployedAt
- GIVEN the clock is `2026-05-01T12:00:00.000Z` and `POST /deploys` records `billing-api` `1.5.0` to `production`
- WHEN `GET /services`
- THEN `billing-api` has `version: "1.5.0"` and `lastDeployedAt: "2026-05-01T12:00:00.000Z"`

### Scenario: Most recent is decided by instant, not by string
- GIVEN an app built with seed service `solo` and deploys `d1` at `2026-01-01T10:00:00.500Z` then `d2` at `2026-01-01T10:00:00Z`
- WHEN `GET /services`
- THEN `solo` has `lastDeployedAt: "2026-01-01T10:00:00.500Z"`
