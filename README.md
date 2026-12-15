# bits

[![GitHub Sponsors](https://img.shields.io/badge/sponsor-30363D?style=for-the-badge&logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/aliir74)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/aliir74)

Ali Irani's one-page experiments — diagrams, recipes, micro-tools. Deployed at [bits.aliirani.com](https://bits.aliirani.com).

Each "bit" is its own folder under the repo root containing a single `index.html` (plus any assets it needs). No build step — Vercel serves the structure as-is.

## Layout

```
bits/
├── index.html                    # landing page (hand-maintained list)
├── animal-classification/
│   └── index.html
└── <slug>/                       # add more here
    └── index.html
```

## Fraction Islands

[Fraction Islands](https://bits.aliirani.com/fraction-islands/) is a Persian math game. Each of ten islands has six problems. Pick an answer or type it using Persian, Arabic or Latin digits. A correct answer adds a piece to the island.

Progress stays in the current browser, separate from Alef Islands. A challenge link contains only the island, the question seed and the answer mode. The game reuses the copy of Three.js and Vazirmatn in `alef-islands/vendor/`.

Serve the repo root over HTTP for local play. Run `node --test tests/fraction-islands.test.mjs` with Node 22.7 or newer to check the course, generated rounds and answer validation.

Open `/tests/fraction-islands.browser.html` on the local server to check phone controls without storage, resuming after declining a challenge, and diagrams with large denominators.

## Add a new bit

1. Create `<slug>/index.html` with your page.
2. Add a `<li>` to the root `index.html` linking to `/<slug>/`.
3. Commit & push — Vercel auto-deploys.

## Deploy

Hosted on Vercel as a static site. `vercel.json` enables clean URLs and trailing slashes, so `/animal-classification/` works without `.html`.

## Conventions

- **Self-contained:** each bit's `index.html` should include all its styles/scripts inline or via CDN. Avoid shared assets unless really needed.
- **No build step:** if a bit needs bundling, it probably belongs in its own repo instead.
- **External APIs welcome:** Wikipedia, GBIF, etc. are fine — they're called client-side.

## Support This Project

If you find this project useful, consider supporting its development:

- Star this repo
- Report bugs and submit PRs
- [Sponsor on GitHub](https://github.com/sponsors/aliir74) or [Buy me a coffee](https://www.buymeacoffee.com/aliir74)
