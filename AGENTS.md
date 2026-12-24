# Working on Ithra

- Confirm branch, latest commit, working tree and dist/data/patches.js before starting. Check ROADMAP.md and the current request. Roadmap ideas are proposals.
- Keep vanilla JS modules and static HTML/CSS. Preserve both file mode and hosted play. Edit source modules, never dist/js/local.js directly. Keep relative URLs working at a subpath.
- Keep rules in dist/js/core/formulas.js, content under dist/data and rendering under dist/js/ui. Keep permanent IDs. Add migrations for schema changes and tests with previous saves. Never commit character exports or private configuration.
- Respect the existing pixel-art scale, rounded panels, touch shortcuts and compact information layout. Use original artwork and names. Do not copy another game's assets.
- Preserve balance unless requested. For idle changes compare fixed tick execution with bulk offline simulation, including random state, inventories and XP thresholds.
- For a release, prepend a numbered entry to dist/data/patches.js and update the documentation. Run npm run portable, npm test and node tools/audit.mjs from the root. Check git diff --check and inspect generated changes. Smoke-test affected pages at narrow and desktop widths.
- Commit source, tests, generated output and new assets together. Report checks, known issues and the branch or commit. Avoid force pushes. A change in one editor only reaches others after push and fetch.
