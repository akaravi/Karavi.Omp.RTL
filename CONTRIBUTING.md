# Contributing

Thanks for helping improve Persian and Arabic terminal rendering in OMP.

## Setup

```sh
git clone https://github.com/akaravi/Karavi.Omp.RTL.git
cd Karavi.Omp.RTL
npm ci
npm run check
```

`npm run check` runs TypeScript validation, linting, the Node test suite, and marketplace catalog validation. `npm run pack:check` verifies the published file set.

## Loading a development build

```sh
omp --no-extensions -e ./karavi-omp-rtl.ts
omp config set extensionRenderers.assistantText true
```

Restart OMP after changing extension code. Alternatively, link the repository (`omp plugin install .`) and restart.

## What to test

- Persian, Arabic, English, and mixed paragraphs.
- Fenced and indented code, inline code, URLs, JSON, and Markdown tables.
- ANSI-colored output and streaming/partial replies.
- Both `native` and `visual` modes, with and without Orca environment variables.
- Windows PowerShell plus at least one POSIX shell when touching install scripts.

Tests must assert invariants (shaping present, Latin/URL/code preserved, width bounded), not a particular shaped glyph string: `bidi-shaper` tables and terminal fonts change across versions.

## Code rules

- Keep the renderer display-only. Never mutate `context.text`, session state, exports, or clipboard content.
- Fenced code and indented code must pass through byte for byte.
- Do not add a second Markdown or BiDi implementation; extend the existing pipeline.
- Keep `package.json`, the marketplace catalog, and `CHANGELOG.md` versions in lockstep.
- Update `README.md` and `README.fa.md` together when documented behavior changes.

## Marketplace changes

The catalog lives at `.omp-plugin/marketplace.json` and uses the OMP/Claude Code catalog format. Run:

```sh
npm run validate:marketplace
```

before opening a pull request. Do not invent catalog fields; only fields documented in the OMP marketplace documentation are read.

## Pull requests

- One concern per pull request.
- Describe the behavior change, the user-visible impact, and the checks you ran.
- Include the output of `npm run check` and `npm run pack:check` in the description.
- Do not bump versions or publish releases in a feature pull request; maintainers do that at release time.

## Security

Do not open a public issue for a vulnerability. Follow [SECURITY.md](SECURITY.md).
