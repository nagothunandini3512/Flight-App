#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Run once in the existing Flight-App/frontend checkout; preserves existing dependencies.
test -f package.json && test -f src/App.jsx || { echo 'Run in Flight-App/frontend after extracting the test bundle.' >&2; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number); if (!((a===20&&b>=19)||(a===22&&b>=12)||a>22)) {console.error("Node 20.19+ (20.x), 22.12+ or newer required");process.exit(1)}'
npm install --save-dev --save-exact vitest@4.0.18 @vitest/coverage-v8@4.0.18 jsdom@26.1.0 @testing-library/react@16.3.0 @testing-library/dom@10.4.1 @testing-library/user-event@14.6.1 @testing-library/jest-dom@6.9.1
npm pkg set 'scripts.test=vitest run --config vitest.config.js' 'scripts.test:watch=vitest --config vitest.config.js' 'scripts.test:coverage=vitest run --config vitest.config.js --coverage'
# Preserve private:true and existing scripts. Ignore generated reports locally and in Git.
touch .gitignore
for pattern in coverage/ reports/; do
  grep -Fxq "$pattern" .gitignore || printf '\n%s\n' "$pattern" >> .gitignore
done
# Exclude generated coverage HTML JS from the existing ESLint config without changing rules.
node --input-type=module <<'JS'
import fs from 'node:fs';
const file = 'eslint.config.js';
if (fs.existsSync(file)) {
  const old = fs.readFileSync(file, 'utf8');
  const updated = old.replace("globalIgnores(['dist'])", "globalIgnores(['dist', 'coverage', 'reports'])");
  if (updated !== old) fs.writeFileSync(file, updated);
}
JS
