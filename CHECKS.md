# Repository checks

Use Node 26 and install ShellCheck. Run `bash .github/check.sh` from the repository root. The same command runs on pull requests and pushes to main. The first run downloads Chromium for Playwright.

| Check | Scope |
| --- | --- |
| Prettier | HTML pages, JSON, workflow and check tooling |
| ShellCheck | The check script |
| oxlint, no warnings allowed | Inline scripts and check tooling |
| `tsc --strict` with `checkJs`, 100% type coverage | Inline scripts and check tooling |
| Package | The files Vercel publishes, copied to `.checks/site` |
| Playwright on Chromium | That package, served with the `vercel.json` routing rules |
| 100% statements, branches, functions and lines | Every inline script, including pages no test opens |

`.github/checks/extract.mjs` copies inline scripts to `.checks/inline` and keeps their line numbers. Tests stay offline: an unexpected external request or page error fails the test.

Coverage counts the inline scripts only. CSS, markup and the check tooling have no coverage gate. Types are JSDoc comments, and lookups of elements the page itself contains use a JSDoc cast.

A new page is checked without setup. If it has a script, add `.github/checks/<slug>.spec.mjs` until coverage is 100%.

Keep handlers in measured scripts. Extraction rejects HTML event attributes, duplicate scripts, unsupported external code and suppression directives. Vercel analytics are supplied by the host.
