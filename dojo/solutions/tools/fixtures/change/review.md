# Review

## Pass 1

| Scenario | Verdict |
|---|---|
| Search by name | OK |
| Unknown widget | KO |

- [CRIT] `src/routes/widgets.ts:20` returns 400 instead of 404 for an unknown widget.
- **[IMPT]** no test for the empty query (tests/widgets.test.ts)
- [IMPT] naming is confusing

## Pass 2

- Search by name: OK
- Unknown widget — OK

No findings.
