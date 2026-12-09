# Flight-App frontend test suite

Additive test kit for the existing React 19 / Vite 7 frontend. No application source, production Vite config, Dockerfile or existing scripts are replaced. The package remains private. Tests use Vitest, React Testing Library, jsdom and mocked Axios methods or an in-memory adapter; they do not call a real backend or mutate a database.

## Install once

Extract the ZIP at the Flight-App repository root. The `frontend/` folder merges into the existing folder. From there:

```sh
cd frontend
bash setup-tests.sh
npm test -- --coverage
```

Use Node 22.12+ (prefer a supported LTS patch) or compatible Node 20.19+ for an existing legacy agent. Commit package.json, package-lock.json, .gitignore, eslint.config.js, vitest.config.js and tests after verifying the test run. The setup script adds exact versions of testing dependencies and updates the lockfile using npm; do not run it on every Jenkins build. Review npm audit and lockfile changes. Existing dependencies are not deliberately upgraded; npm may resolve transitive changes. The separate test config leaves vite.config.js unchanged.

## CI commands

```sh
npm ci
npm test -- --coverage
npm run build
```

Outputs: `coverage/lcov.info` (SonarQube), `coverage/index.html` (HTML coverage), `coverage/coverage-summary.json` (machine-readable coverage), `reports/junit.xml` (Jenkins JUnit). Report generation requires a successful test setup. Archive reports even if tests fail where available.

SonarQube: run scanner from frontend with `-Dsonar.sources=src -Dsonar.tests=tests -Dsonar.javascript.lcov.reportPaths=coverage/lcov.info`. If scanning repository root, prefix paths with `frontend/`. JUnit is for Jenkins (not directly imported into SonarQube as a generic test execution report).

## Scope and validation

Tests cover login, registration, profile password changes, flight list and booking, flight detail and reservation CRUD, reservation list, staff flight CRUD, guest route guards, session recovery and logout, navigation, and real Axios interceptor behavior with fake transport. All fixtures are synthetic. No snapshots, live API calls, arbitrary sleeps or blanket coverage exclusions.

Coverage includes all src JS/JSX files, including untested entrypoints. No hard coverage threshold is enabled: measure the baseline first and set a realistic ratcheting threshold (e.g. 80% lines/functions, 70% branches/statements as a target, not a measured result). A failed test returns a nonzero exit status. These tests are a frontend unit/component/integration baseline, not end-to-end browser/backend security tests. The current App route guards redirect before asynchronous session hydration on direct protected URLs; test suite does not assert successful authenticated deep-linking. Backend authorization must be independently tested. Existing app lint failures may remain.

Validation limitation: source inspected from GitHub, but network access in the generation environment prevented dependency installation and running the suite. No verified pass count or coverage percentage is claimed. Run on your checkout and inspect results before enforcing the quality gate.
