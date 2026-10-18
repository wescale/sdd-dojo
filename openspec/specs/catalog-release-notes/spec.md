# catalog-release-notes Specification

## Purpose

A release-notes script that consumes `GET /services`. It has no test on purpose: it is the
hidden consumer that ticket T2 silently breaks, and the "unknown unknown" of workshop step 5.

## Requirements

### Requirement: Release notes from the service list
The template SHALL include a script, runnable with `npm run release-notes`, that calls
`GET /services` on a running Catalog server (base URL configurable, defaulting to the local dev
server). It prints one Markdown line per service with the service name and its `currentVersion`.

#### Scenario: Notes generated
- **WHEN** the server is running and `npm run release-notes` is executed
- **THEN** the output lists each service with its current version, e.g. `- billing-api: 1.4.0`

### Requirement: Consumer is discoverable but untested
The script SHALL read the field by its literal name `currentVersion`, so a text search for that
name finds it. It SHALL declare its own response type instead of importing the app's domain
types. No automated test SHALL execute or import it.

#### Scenario: Text search finds the consumer
- **WHEN** a participant or agent searches the sandbox for `currentVersion`
- **THEN** `scripts/release-notes.ts` appears in the results alongside the domain and route files

#### Scenario: Not covered by tests
- **WHEN** `npm test` runs
- **THEN** no test file imports or executes `scripts/release-notes.ts`

### Requirement: Landmine fails silently
If `GET /services` renames `currentVersion` (as T2 asks), `npm test` SHALL stay green once the
existing tests are updated for the new field. The script SHALL keep running without a crash or
type error but print `undefined` versions.

#### Scenario: Rename passes tests but breaks the script
- **WHEN** `currentVersion` is renamed to `version` in `GET /services` and only the app's own tests are updated
- **THEN** `npm test` passes, and `npm run release-notes` exits 0 while printing `undefined` instead of versions
