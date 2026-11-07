# Spec Delta

## MODIFIED Requirements

### Requirement: Fair assertions
A suite SHALL assert only behavior stated in its ticket or established by the baseline app. It
SHALL NOT depend on response fields, ordering or messages the ticket leaves open.

#### Scenario: Error message wording free
- **WHEN** a participant's 404 uses a different `error.message` text
- **THEN** the suite still passes as long as status and `error.code` match

### Requirement: Suites are self-verified
The repository SHALL include a reference patch for T1 and a self-test command that shows:
- the suite fails on the pristine template;
- the suite passes once the reference patch is applied;
- the suite fails on at least two deliberately wrong variants (e.g. oldest-first sort, limit
  clamped instead of rejected).

#### Scenario: Pristine template fails
- **WHEN** the self-test runs the T1 suite on an unmodified template copy
- **THEN** the suite fails, and the self-test counts that as expected

#### Scenario: Wrong variant caught
- **WHEN** the self-test runs the T1 suite on a reference copy changed to clamp `limit=51` to 50
- **THEN** the suite fails, and the self-test counts that as expected

#### Scenario: No T3 material
- **WHEN** `dojo/gates/acceptance/` is listed
- **THEN** it has no T3 suite and no T3 patch, and the self-test runs no T3 case

## REMOVED Requirements

### Requirement: T3 coverage
**Reason**: T3 and the boss gate are dropped; only step 2 runs a hidden suite, on T1.
**Migration**: None. The T1 suite and its self-test are unchanged.
