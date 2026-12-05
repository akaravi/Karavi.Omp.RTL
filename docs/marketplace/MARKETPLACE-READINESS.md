# Marketplace Readiness

Status: **released as `v0.5.0`; no external submission target exists.**

Prepared and released: 2026-12-05. Current version: `0.5.0`. Release commit: `d1ec069`. Tag: `v0.5.0`. GitHub release: <https://github.com/akaravi/Karavi.Omp.RTL/releases/tag/v0.5.0>. NPM publication was not performed.

## Decision summary

| Question | Answer | Evidence |
| --- | --- | --- |
| Is there an official central marketplace? | No | OMP docs: "omp has no central store"; discovery uses catalogs the user adds |
| Is a marketplace PR/issue required? | No | Marketplaces are publisher-owned Git repositories |
| Is npm publication required? | No | Git/local marketplace installs copy source and install dependencies with Bun |
| Is the plugin discoverable? | Yes, after repository publication | `.omp-plugin/marketplace.json` + `omp plugin marketplace add akaravi/Karavi.Omp.RTL` |
| Does the extension load from a marketplace install? | Yes, verified | Isolated install cached `package.json#omp.extensions` and imported the module |
| Does the package validate? | Yes | `npm pack --dry-run` and `npm publish --dry-run` pass |
| Do tests pass? | Yes | 23/23 |

## Official requirements applied

- Catalog: `.omp-plugin/marketplace.json` (OMP-preferred path).
- Marketplace name: `karavi-omp`; plugin ID: `karavi-omp-rtl@karavi-omp`.
- Required catalog fields present: `name`, `owner.name`, `plugins`.
- Plugin source: `./` (repository root package).
- Extension manifest: `package.json#omp.extensions` → `./karavi-omp-rtl.ts`.
- Dependency installation: `bidi-shaper` declared in `dependencies`, installed in the cache by OMP's `bun install --production --ignore-scripts`.
- Naming: ASCII letters/digits/hyphens only, starts and ends alphanumeric, under 64 characters.
- Version resolution: `package.json#version` = catalog entry version = catalog metadata version = `0.5.0`.

## Omitted package fields

`main`, `exports`, and `publishConfig` are intentionally absent. OMP loads the extension through `package.json#omp.extensions` and a filesystem path, not Node package resolution, so a `main`/`exports` entry would add a second, untested entry contract. The package name is unscoped, so npm's default public access applies without `publishConfig`. `engines.node` describes the dependency/test floor; the extension itself runs inside OMP's Bun runtime.

## Files changed

Modified:

- `README.md` — English public README replacing the Persian-only, machine-specific version.
- `install.ps1` — preflight checks, new package name, legacy cleanup, dependency handling, backup reporting.
- `package.json` — public metadata, scripts, dev tooling, name/version normalization.
- `package-lock.json` — regenerated for `karavi-omp-rtl@0.5.0` and dev dependencies.
- `karavi-opm-rtl.ts` → `karavi-omp-rtl.ts` — renamed; ANSI masking; session-entry filtering; `KARAVI_OMP_*` settings with legacy fallback.
- `.gitignore` — ignores `*.tgz`.

Created:

- `.omp-plugin/marketplace.json`
- `.github/workflows/ci.yml`
- `.github/workflows/release.yml`
- `.oxlintrc.json`
- `CHANGELOG.md`
- `CONTRIBUTING.md`
- `README.fa.md`
- `SECURITY.md`
- `install.sh`
- `scripts/validate-marketplace.mjs`
- `tests/rtl.test.ts`
- `tsconfig.json`
- `docs/marketplace/MARKETPLACE-REQUIREMENTS.md`
- `docs/marketplace/PROJECT-AUDIT.md`
- `docs/marketplace/MARKETPLACE-READINESS.md`
- `docs/marketplace/TEST-REPORT.md`
- `docs/marketplace/SUBMISSION-GUIDE.md`
- `docs/marketplace/RELEASE-CHECKLIST.md`
- `docs/marketplace/PULL-REQUEST-DRAFT.md`

## Commands executed

| Command | Result |
| --- | --- |
| `git status --short`, `git log --oneline -5`, `git remote -v` | Clean baseline; remote `akaravi/Karavi.Omp.RTL` |
| `npm view karavi-omp-rtl version` / `npm view karavi-opm-rtl version` | 404 for both: names unclaimed |
| `npx tsc --noEmit` | Pass |
| `oxlint --deny-warnings karavi-omp-rtl.ts tests scripts` | Pass after ANSI rule config |
| `node --import tsx --test tests/*.test.ts` | 23/23 pass |
| `npm run check` | Pass |
| `npm pack --dry-run` | Pass: 8 files, 18.6 kB packed, 51.9 kB unpacked |
| `npm publish --dry-run` | Pass: exit 0, warns login required, no upload |
| `node scripts/validate-marketplace.mjs` | Pass |
| `omp config path` | Resolved isolated profile correctly |
| `omp plugin marketplace add <local copy>` | Pass |
| `omp plugin marketplace add akaravi/Karavi.Omp.RTL` (after push) | Pass from GitHub |
| `omp plugin discover karavi-omp` | Pass: listed 0.5.0 |
| `omp plugin install --dry-run karavi-omp-rtl@karavi-omp` | Pass: no mutation |
| `omp plugin install karavi-omp-rtl@karavi-omp` | Pass from the local catalog and again from GitHub after push |
| `omp plugin list --json` | Pass: marketplace entry, version 0.5.0 |
| `omp plugin doctor` | Pass with expected marketplace-only `package_manifest` warning |
| Cached `node --input-type=module -e "import('./karavi-omp-rtl.ts')"` | Pass: factory and formatter exported; dependency resolved |
| `git push origin main` | Pass: `36e0692..d1ec069` |
| `gh release create v0.5.0` | Pass: tag at `d1ec069`, release published |
| Cleanup of isolated `PI_CONFIG_DIR` | Removed |

## Test and validation results

- Typecheck: pass.
- Lint: pass.
- Tests: 23 pass, 0 fail.
- Marketplace schema/version/source validation: pass.
- Package contents: 8 files, no tests/docs/CI/node_modules.
- `npm publish --dry-run`: pass, not published.
- Isolated OMP marketplace install: pass.
- Extension import from the cached install: pass.
- Dependency install in cache (`bidi-shaper`): pass.

## Publication blockers

Hard blockers: none.

Completed with explicit approval:

1. Commit `d1ec069` and push to `main`.
2. Tag `v0.5.0` and GitHub release.
3. Real GitHub marketplace add + install verified on an isolated profile.

Remaining optional gates:

1. Publish to npm (optional).
2. Announce the marketplace source.

## Remaining issues and risks

| Issue | Impact | Status |
| --- | --- | --- |
| No central store, so no official listing | Discovery depends on the repository README and users adding the marketplace | Documented; expected OMP design |
| Orca `/rtl-read` not re-tested interactively | Could fail if `orca` is absent or its CLI changes | Rendering path independent; documented |
| CI workflows never executed | Linux/macOS behavior unproven | Workflows are standard Node matrix; first push will run |
| Install scripts not run against the real profile | Script errors would surface only on user machines | Underlying commands tested in isolation; scripts are thin wrappers |
| Marketplace install from Git copies repository `.git` | Extra cache size | Minor; follows documented `source: "./"` |
| npm trusted publishing unverified | Release workflow npm path untested | Manual `workflow_dispatch`, token fallback documented |
| OMP API drift | Future OMP versions may change renderer signatures | Tested against 19.4.4; uses documented API only |

## Exact next steps

1. Review the diff; confirm the rename and 0.5.0 version.
2. Commit: `git add -A && git commit -m "release: karavi-omp-rtl 0.5.0"` (approval required).
3. Push `main`, then create `v0.5.0` via the manual Release workflow or `git tag`.
4. Verify installation from GitHub on a clean profile:
   `omp plugin marketplace add akaravi/Karavi.Omp.RTL`
   `omp plugin install karavi-omp-rtl@karavi-omp`
5. Optionally publish to npm with trusted publishing; then verify `omp plugin install karavi-omp-rtl`.
6. Update the repository description to mention OMP RTL/BiDi and the marketplace command.

## Official references

- OMP marketplace: <https://github.com/can1357/oh-my-pi/blob/main/docs/marketplace.md>
- Authoring marketplaces: <https://github.com/can1357/oh-my-pi/blob/main/docs/skills/authoring-marketplaces.md>
- Authoring extensions: <https://github.com/can1357/oh-my-pi/blob/main/docs/skills/authoring-extensions.md>
- Extension loading: <https://github.com/can1357/oh-my-pi/blob/main/docs/extension-loading.md>
- Plugin installer plumbing: <https://github.com/can1357/oh-my-pi/blob/main/docs/plugin-manager-installer-plumbing.md>
- User docs: <https://omp.sh/docs/plugins> and <https://omp.sh/docs/extension-authoring>
