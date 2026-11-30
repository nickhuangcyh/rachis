# Contributing to Rachis

Thanks for your interest in Rachis! Bug reports, ideas, docs fixes, translations and code are all welcome.

## Ground rules

- Be kind. This project follows the [Code of Conduct](CODE_OF_CONDUCT.md).
- For anything bigger than a small fix, please [open an issue](https://github.com/nickhuangcyh/rachis/issues/new/choose) first so we can agree on the approach.
- Security issues: **don't** open a public issue. See [SECURITY.md](SECURITY.md).

## Development setup

Requirements: **Node.js 18+** and **git**. There are no npm dependencies, so there is nothing to install.

```bash
git clone https://github.com/nickhuangcyh/rachis.git
cd rachis
npm test
```

## Where to make changes

| You want to change | Edit | Then |
| :--- | :--- | :--- |
| The script | `src/rachis-tool.mjs` | `npm run sync` (copies it into every skill) |
| A template | `templates/*.md` | `npm run sync` |
| A skill's behavior | `skills/rachis-*/SKILL.md` | — |
| Documentation | `README.md` | see [Translations](#translations) |

Never edit the copies under `skills/*/scripts/` or `skills/*/references/` by hand: each skill must work when installed alone, so they are byte-identical copies of `src/` and `templates/`, and the test suite fails if they drift.

## Before you open a pull request

CI only runs on pushes to `main`, so please run the full check locally:

```bash
npm test             # unit tests (node:test, real temp git repos)
npm run sync:check   # skill copies match src/ and templates/
npm run i18n:check   # translated READMEs match README.md's structure
```

- Add or update tests for behavior changes (`tests/`).
- Keep the script **zero-dependency** and compatible with Node 18.
- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:` …).
- Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for user-visible changes.

## Translations

`README.md` (English) is the source of truth. Translations live in `docs/i18n/README.<lang>.md`.

`npm run i18n:check` enforces that every translation:

- has the same number of `##` and `###` headings as `README.md`;
- has the same fenced code blocks, and every non-`text` block (`bash`, `json`, `markdown`) is **verbatim**. Only `text` blocks (directory trees, example dialogues) may be translated;
- links to every other language in the switcher line, and has no broken relative links (use `../../` to reach the repo root);
- starts with `<!-- i18n-source: README.md @ <hash> -->`, the first 12 hex chars of the SHA-256 of the `README.md` it was translated from.

If the hash no longer matches the current `README.md`, the check prints an "may be outdated" **warning** but does not fail. So you can change the English README without updating every translation in the same PR. Whoever updates a translation later should bring it in line with the English version and refresh the hash:

```bash
node -e "console.log(require('crypto').createHash('sha256').update(require('fs').readFileSync('README.md')).digest('hex').slice(0,12))"
```

### Adding a new language

1. Add `{ code, label }` to `LANGS` in `scripts/check-i18n.mjs`.
2. Create `docs/i18n/README.<code>.md` following the rules above.
3. Add the new language to the switcher line of `README.md` **and every existing translation**.
4. Run `npm run i18n:check` and `npm test`.

Corrections from native speakers are especially welcome; the initial translations were machine-assisted.
