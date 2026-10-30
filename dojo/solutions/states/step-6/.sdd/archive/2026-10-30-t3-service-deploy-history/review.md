# T3 — review

## Pass 1

| Scenario | Verdict |
|---|---|
| Service history lists every environment, newest first | OK |
| from and to filter the service history inclusively | OK |
| Date-only bounds cover whole days | OK |
| from after to compares effective instants | OK |
| Only from gives no upper bound | OK |
| Only to gives no lower bound | OK |
| from equal to to returns the deploy at that instant | OK |
| Bounds compare instants, not strings | OK |
| Service history orders by deployedAt instant, not store order | OK |
| Default limit returns the 10 most recent deploys of the service | OK |
| limit caps the filtered service history | OK |
| Invalid limit on the service history is refused | OK |
| Invalid dates are refused | OK |
| from after to is refused | OK |
| Unknown service returns 404 | OK |
| Unknown service wins over an invalid limit | OK |
| Unknown service wins over an invalid date | OK |
| Known service without deploys in range returns an empty array | OK |

### Findings
- [IMPT] src/store/catalog-store.ts:68 — The tie-break `|| b.index - a.index` (deploys with the same time: the most recently recorded comes first) has no test on `/services/:id/deploys`. The archived spec (`.sdd/specs/deploys/spec.md:83-95`) requires this, and the ticket and proposal adopt it for the service history. No test in the new block has two deploys at the same time, and no test does a `POST /deploys` then reads the history. If the tie-break were removed, the stable sort would list tied deploys oldest-recorded first and every test would still pass. — Expected: in `tests/deploys.test.ts`, a test that fixes the clock, records two `billing-api` deploys with `POST /deploys`, and checks that `GET /services/billing-api/deploys?limit=2` returns B then A. A matching scenario should be added to `spec-delta.md`.
- [IMPT] src/routes/deploys.ts:109 — The proposal decides that the service id is matched case-sensitively (`proposal.md:42-43`), and the archived spec has the same rule for environments (`spec.md:63-67`). No scenario or test covers it: nothing calls `GET /services/Billing-API/deploys`. — Expected: a scenario plus a test asserting `404` and `not_found` for a wrong-case service id.

## Pass 2

| Scenario | Verdict |
|---|---|
| Service history lists every environment, newest first | OK |
| from and to filter the service history inclusively | OK |
| Date-only bounds cover whole days | OK |
| from after to compares effective instants | OK |
| Only from gives no upper bound | OK |
| Only to gives no lower bound | OK |
| from equal to to returns the deploy at that instant | OK |
| Bounds compare instants, not strings | OK |
| Service history orders by deployedAt instant, not store order | OK |
| Default limit returns the 10 most recent deploys of the service | OK |
| limit caps the filtered service history | OK |
| Invalid limit on the service history is refused | OK |
| Invalid dates are refused | OK |
| from after to is refused | OK |
| Unknown service returns 404 | OK |
| Service id is matched case-sensitively | OK |
| Deploys at the same instant list the most recently recorded first | OK |
| Unknown service wins over an invalid limit | OK |
| Unknown service wins over an invalid date | OK |
| Known service without deploys in range returns an empty array | OK |

### Findings
No findings.
