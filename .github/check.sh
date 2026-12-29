#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
export PATH="$PWD/node_modules/.bin:$PATH"
prettier --check "*.html" "*/index.html"
node --test .github/pages.test.mjs
git archive -o "$(mktemp -d)/site.zip" HEAD -- .
