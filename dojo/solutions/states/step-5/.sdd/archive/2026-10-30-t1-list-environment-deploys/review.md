# T1 — review

## Pass 1

| Scenario | Verdict |
|---|---|
| Default listing returns the 10 most recent deploys of the environment | OK |
| Only deploys of the requested environment are returned | OK |
| limit caps the number of deploys | OK |
| limit bounds 1 and 50 are accepted | OK |
| Out-of-range or non-integer limit is refused | OK |
| Non-canonical integer forms of limit are refused | OK |
| Repeated limit parameter is refused | OK |
| Unknown environment returns 404 | OK |
| Environment name is case-sensitive | OK |
| Unknown environment wins over an invalid limit | OK |
| Known environment without deploys returns an empty array | OK |
| Newly recorded deploy appears first | OK |
| Deploys with the same deployedAt are listed most recently recorded first | OK |

### Findings
- [IMPT] src/store/catalog-store.ts:49 — No test checks the binding decision to sort by `Date.parse(deployedAt)` (proposal.md:29). Every test uses data stored in time order: the seed `src/store/seed.json` is chronological, and each test POST gets a later timestamp. If the comparator were only `b.index - a.index` (reverse insertion order), or compared `deployedAt` as strings, `npm test` would still pass. — Add a test that builds the app with a custom seed whose array order differs from its `deployedAt` order. It should also include one deploy without milliseconds (`...T12:00:00Z`) and one with `.000Z` at nearby instants, so the newest-first-by-instant order is what the test checks.

## Pass 2

| Scenario | Verdict |
|---|---|
| Default listing returns the 10 most recent deploys of the environment | OK |
| Only deploys of the requested environment are returned | OK |
| limit caps the number of deploys | OK |
| limit bounds 1 and 50 are accepted | OK |
| Out-of-range or non-integer limit is refused | OK |
| Non-canonical integer forms of limit are refused | OK |
| Repeated limit parameter is refused | OK |
| Unknown environment returns 404 | OK |
| Environment name is case-sensitive | OK |
| Unknown environment wins over an invalid limit | OK |
| Known environment without deploys returns an empty array | OK |
| Newly recorded deploy appears first | OK |
| Deploys with the same deployedAt are listed most recently recorded first | OK |

### Findings
No findings.
