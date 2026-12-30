#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
export PATH="$PWD/node_modules/.bin:$PATH"
checks=.github/checks

shellcheck .github/check.sh
prettier --check "**/*.html" "**/*.json" "**/*.mjs" ".github/**/*.yml"

# Lint and type check the check tooling and every inline script.
node "$checks/extract.mjs"
oxlint --deny-warnings "$checks"
oxlint --deny-warnings --no-ignore .checks/inline
for project in tsconfig.json tsconfig.inline.json; do
  tsc -p "$checks/$project"
  type-coverage -p "$checks/$project" --strict --at-least 100
done

# Package the site, then run the browser tests with 100% coverage on that package.
node "$checks/build.mjs"
playwright install chromium
playwright test -c "$checks/playwright.config.mjs"
