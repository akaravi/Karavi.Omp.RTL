# Pull Request Draft

## Status

No external pull request or issue was submitted. OMP has no central marketplace registry, so there is no registration PR to open. This document contains two drafts for later, both requiring explicit approval.

---

## Draft A — internal repository pull request

Use this to land the 0.5.0 preparation work in `akaravi/Karavi.Omp.RTL`.

**Title**

`release: prepare karavi-omp-rtl 0.5.0 for OMP marketplace distribution`

**Body**

```markdown
## Summary

Prepares the RTL extension for public OMP distribution and self-hosted
marketplace discovery.

- Adds `.omp-plugin/marketplace.json` with `karavi-omp-rtl@karavi-omp`.
- Normalizes the package/plugin/file name from `karavi-opm-rtl` to
  `karavi-omp-rtl`; keeps `/rtl-read` and `KARAVI_OPM_RTL_*` aliases.
- Publishes complete npm metadata and an 8-file, 18.6 kB tarball.
- Masks ANSI CSI/OSC sequences during BiDi shaping and excludes them from width.
- Adds 23 tests covering the four required Persian/English/mixed samples plus
  code, JSON, tables, URLs, commands, ANSI, streaming, wrapping, CRLF, numbers,
  empty input, emoji, and mode detection.
- Adds typecheck, lint, marketplace validation, CI matrix, and a manual release
  workflow.
- Adds English/Persian READMEs, changelog, contribution, security, and
  marketplace readiness reports.

## Version

0.4.3 -> 0.5.0. Pre-1.0 minor: package rename is breaking only for the private
unpublished package name. No extension behavior removed.

## Verification

- `npm run check` — pass
- `npm pack --dry-run` — pass (8 files, 18.6 kB)
- `npm publish --dry-run` — pass, nothing published
- `omp plugin marketplace add <local>` + `discover` + `install --dry-run` +
  `install` in an isolated `PI_CONFIG_DIR` — pass
- Cached extension imports successfully; `bidi-shaper` installed in the cache

## Not included

No tag, GitHub release, npm publication, or push. Those are release-time
maintainer actions.

## Official references

- https://github.com/can1357/oh-my-pi/blob/main/docs/marketplace.md
- https://github.com/can1357/oh-my-pi/blob/main/docs/skills/authoring-marketplaces.md
- https://omp.sh/docs/plugins
```

---

## Draft B — optional listing in a third-party catalog

Only use this after identifying an **active** catalog and receiving approval. Do not open this against `can1357/oh-my-pi`; it is not a registry. `srobroek/omp-plugins` is archived as of 2026-11-20 and is not a viable target.

**Title**

`catalog: add karavi-omp-rtl (Persian/Arabic RTL rendering for OMP)`

**Body**

```markdown
## Plugin

- ID: `karavi-omp-rtl@karavi-omp`
- Source: https://github.com/akaravi/Karavi.Omp.RTL
- License: Apache-2.0
- Version: 0.5.0

## What it does

Display-only Persian and Arabic RTL rendering for OMP assistant replies. It
shapes and reorders RTL prose for terminals that do not implement Unicode BiDi,
preserves English/code/URLs/tables, masks ANSI sequences, and adds an Orca
reading view. The stored session text and model context are never modified.

## Catalog entry

```json
{
  "name": "karavi-omp-rtl",
  "description": "Display-only Persian and Arabic RTL rendering for OMP assistant replies.",
  "version": "0.5.0",
  "source": {
    "source": "github",
    "repo": "akaravi/Karavi.Omp.RTL",
    "ref": "v0.5.0"
  },
  "category": "accessibility",
  "homepage": "https://github.com/akaravi/Karavi.Omp.RTL#readme",
  "repository": "https://github.com/akaravi/Karavi.Omp.RTL",
  "license": "Apache-2.0",
  "keywords": ["rtl", "bidi", "persian", "farsi", "arabic", "terminal"]
}
```

## Verification performed by the publisher

- Marketplace catalog validates against the documented OMP schema.
- Isolated `omp plugin marketplace add` / `discover` / `install` passes.
- 23 automated tests pass; typecheck, lint, package dry-run pass.
- No runtime secrets, network calls, or filesystem writes in extension code.
```

Before submitting, verify the target catalog is active, read its contribution rules, and use its exact entry schema rather than copying this JSON blindly.
