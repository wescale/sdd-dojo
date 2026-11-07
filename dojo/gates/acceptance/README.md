# Acceptance suite (facilitator notes)

The hidden vitest suite for `backlog/T1.md`, run by the step 2 gate. It lives here, outside the
sandbox template, and is never copied into a participant's sandbox. The suite imports `buildApp()` from
the sandbox's `src/app.ts` (alias `@sandbox/app`), builds the app with its own seed, and checks it
over HTTP with supertest. They assert status codes, `error.code`, ids and order, never message
text.

| File | Checks |
|---|---|
| `t1.acceptance.test.ts` | `GET /environments/:env/deploys`: env filter, newest first, default limit 10, limit 1–50 else 400, unknown env 404, empty env `[]` |
| `reference/t1.patch` | minimal reference implementation |
| `selftest.ts` | proves the suite right: pristine RED, reference GREEN, wrong variants RED |

## Run the suite against a sandbox

From `dojo/`, once (`npm ci`), then with the sandbox's own dependencies installed:

```bash
SANDBOX_PATH=../sandbox npx vitest run --config gates/acceptance/vitest.config.ts t1
SANDBOX_PATH=../sandbox npm run acceptance -- t1      # same thing, via the npm script
```

`SANDBOX_PATH` may be relative to `dojo/` or absolute. If it is unset or has no `src/app.ts`,
vitest stops at startup with exit code 1 and a message naming the missing file.

### Machine-readable result (for gates)

Add `--reporter=json`: the JSON report goes to stdout (or to a file with `--outputFile=<path>`).
Exit code 0 means every check passed. Read `numTotalTests` / `numFailedTests` and each
`assertionResults[].title` to build gate messages.

```bash
SANDBOX_PATH=../sandbox npx vitest run --config gates/acceptance/vitest.config.ts --reporter=json t1
```

## Self-test

```bash
npm run selftest:acceptance
```

Copies the template to a temp dir, runs `npm ci`, then prints one line per case and exits 0 only
if every case matches:

- pristine template: T1 suite RED;
- after `reference/t1.patch`: sandbox `npm test` GREEN, T1 GREEN;
- mutants on the T1 copy, each RED on the T1 suite: oldest-first sort, limit clamped instead of
  rejected, 400 instead of 404 for an unknown environment.

A RED only counts when tests ran and an assertion failed; a suite that crashes is a setup error.
Mutants are exact string substitutions on the reference code, and each must match exactly once,
so editing the reference patch means updating `MUTANTS` in `selftest.ts`.

To regenerate the reference patch, make the change in a git copy of the template and save
`git diff`. Apply a patch from inside a directory that is
its own git repo (or outside any repo): run from a subdirectory of another repo, such as a
`sandbox/` without its own `git init`, `git apply` silently skips every file.

## Lockfiles

`sandbox-template/package-lock.json` and `dojo/package-lock.json` are committed and must stay
that way: without a lockfile, npm 10 (bundled with Node 22) crashes while resolving vitest 4's
peer dependencies (`Cannot read properties of null (reading 'edgesOut')`). With the lockfile,
`npm install` and `npm ci` work on npm 10 and 11. Regenerate a lockfile with npm 11:
`npx npm@11 install`.

## T2 landmine check

`scripts/release-notes.ts` reads `currentVersion` from `GET /services` and no test covers it.
Applying T2's rename to the route and the app's own tests keeps `npm test` green while the
script silently prints `undefined`. To check it by hand (from the repo root):

```bash
D=$(mktemp -d) && rsync -a --exclude node_modules dojo/sandbox-template/ "$D/"
cd "$D" && npm ci
perl -0pi -e 's/res\.json\(store\.listServices\(\)\);/res.json(store.listServices().map(({ currentVersion, ...rest }) => ({ ...rest, version: currentVersion })));/' src/routes/services.ts
perl -0pi -e 's/(describe\("GET \/services", .*?)currentVersion: "1\.4\.0"/$1version: "1.4.0"/s; s/expect\(res\.body\)\.toEqual\(seed\.services\)/expect(res.body).toEqual([{ id: "solo", name: "Solo", team: "core", version: "0.1.0" }])/' tests/services.test.ts
npm test                                   # green
PORT=3457 npx tsx src/server.ts &
until curl -sf localhost:3457/services > /dev/null; do sleep 0.5; done
CATALOG_URL=http://localhost:3457 npm run release-notes   # exit 0, every version is "undefined"
kill %1
```

Copy the template with `rsync --exclude node_modules` (or without a `node_modules/` at all):
macOS `cp -r` flattens the `node_modules/.bin` symlinks and breaks `tsx` and `vitest`.
