# Project Audit

Audit date: 2026-12-05. Repository state before changes: two commits (`36e0692 first push`, `a38ddac Initial commit`), clean working tree, no uncommitted user changes to preserve.

## Baseline inventory

| Item | Before |
| --- | --- |
| Source | `karavi-opm-rtl.ts` (11.9 kB), single extension module |
| Manifest | `package.json` 0.4.3, `private: true`, only `omp.extensions` and one dependency |
| Lockfile | `package-lock.json` with `bidi-shaper@0.1.2` |
| Docs | Persian-only `README.md` with a hardcoded `D:\SourceKaravi\...` install path |
| License | Apache-2.0 (`LICENSE` present) |
| Install | Windows-only `install.ps1`; used `omp config path`, `omp plugin link`, `omp config set` |
| CI/CD | None |
| Tests | None |
| Marketplace | None |
| Version consistency | Only `package.json` and the lockfile carried a version |

## Findings and disposition

| # | Finding | Severity | Disposition |
| --- | --- | --- | --- |
| 1 | Package/plugin/file name used `OPM` instead of `OMP` | Medium | Renamed to `karavi-omp-rtl`; package was private and unpublished, so no external consumers break. Old plugin link is removed by the install scripts; old config variables remain aliases. |
| 2 | `private: true` blocked npm publication | Medium | Removed. NPM remains optional; nothing was published. |
| 3 | No marketplace catalog | Blocker for marketplace discovery | Added `.omp-plugin/marketplace.json` with `karavi-omp-rtl` sourced from `./`, validated locally and in an isolated OMP profile. |
| 4 | No repository/homepage/bugs/license/keywords/engines/file list | Medium | Added to `package.json`; tarball is 8 files, 18.6 kB. |
| 5 | No tests | High | Added 23 tests covering the requested samples and edge cases; all pass. |
| 6 | No type checking or linting | Medium | Added `tsconfig.json`, TypeScript, `tsx`, `oxlint`; `npm run check` passes. |
| 7 | README hardcoded a local Windows path | High for public users | Replaced with verified marketplace/Git/local instructions; Persian README retained and expanded. |
| 8 | `install.ps1` renamed legacy extension files silently and assumed npm/omp availability | Medium | Rewrote with preflight checks, legacy plugin cleanup, backup reporting, and dependency handling; added `install.sh`. |
| 9 | ANSI escapes were not masked during shaping and counted toward width | Medium | Added CSI/OSC masking and ANSI-stripped width calculation; regression test added. |
| 10 | `/rtl-read` assumed every session branch entry has `message` | Low | Now requires `type === "message"` (or absent type for compatibility) and a message object before use. |
| 11 | Config names used `KARAVI_OPM_*` | Low | Added `KARAVI_OMP_*` names with legacy fallbacks; documented both. |
| 12 | No CI, release workflow, changelog, contribution, or security policy | Medium | Added CI, a manual release workflow, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`. |
| 13 | No cross-platform install path | Medium | `install.sh` plus Git/marketplace commands that are platform-independent. |
| 14 | Marketplace catalog metadata and package version could drift | Medium | `scripts/validate-marketplace.mjs` enforces version equality and extension existence; runs in CI and `npm run check`. |
| 15 | Local `/rtl-read` server could expose replies | Low, accepted | Loopback-only, random path, 60-second lifetime, HTML escaping; documented in `SECURITY.md`. |

## Naming decision

The old name `karavi-opm-rtl` was wrong (`OPM` vs `OMP`) and had never been published to npm. Both npm names were unclaimed. Renaming now avoids shipping a permanent misspelling in plugin IDs, cache directories, and package metadata.

Backward compatibility kept:

- Slash command remains `/rtl-read`.
- `KARAVI_OPM_RTL_MODE`, `KARAVI_OPM_RTL_WIDTH`, and `KARAVI_OPM_RTL_FONT` still work.
- The install scripts detect and uninstall the old `karavi-opm-rtl` link and back up legacy standalone extension files.
- Version 0.5.0 is a pre-1.0 minor release; the rename is called out in `CHANGELOG.md`.

## Security review

- No credentials, tokens, local absolute paths, or machine-specific values remain in tracked files.
- `install.ps1` no longer embeds a repository path.
- `/rtl-read` binds to `127.0.0.1`, serves a single random path, escapes HTML, and uses `execFile` with an argument array (no shell interpolation).
- One runtime dependency (`bidi-shaper`, MIT) is pinned by lockfile; marketplace installs use `bun install --production --ignore-scripts`.
- Extension code performs no filesystem writes, network calls, or child processes outside the explicit `/rtl-read` command.
- GitHub workflows use `GITHUB_TOKEN`, optional `NPM_TOKEN` secret, and no inline secrets.

## Packaging review

- `files` includes only the extension, install scripts, READMEs, changelog, and license.
- Tests, CI, docs, and `node_modules` are excluded from the npm tarball.
- `npm pack --dry-run` succeeds: `karavi-omp-rtl-0.5.0.tgz`, 8 files, 18.6 kB packed / 51.9 kB unpacked.
- Marketplace cache install copies the repository source; declared dependencies are installed in the cache. Verified `bidi-shaper` present in the cached plugin's `node_modules`.

## Remaining audit notes

- The repository has no `.gitattributes`; line endings currently follow each file. Not a publication blocker.
- `package-lock.json` retains dev dependencies (expected for CI); the published package excludes them.
- A Git-sourced marketplace install copies the repository root, including `.git` when OMP clones it. This is a size overhead only and follows the documented `"source": "./"` pattern.
