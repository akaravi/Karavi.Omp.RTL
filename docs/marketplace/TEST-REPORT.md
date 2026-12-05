# Test Report

Run date: 2026-12-05.

## Environment

| Component | Value |
| --- | --- |
| OS | Windows 11 (10.0.26300), x64 |
| Shell | Git Bash 5.3 |
| Node | v26.13.1 |
| npm | 11.20.0 |
| OMP | `omp/19.4.4` |
| TypeScript | local dev dependency |
| Test runner | `node --test` via `tsx` |
| Isolated OMP config | `PI_CONFIG_DIR=.omp-rtl-test-<pid>` (removed after the run) |

## Commands and results

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass, no diagnostics |
| `npx oxlint --deny-warnings karavi-omp-rtl.ts tests scripts` | Pass after disabling `no-control-regex` in `.oxlintrc.json` (ANSI regex is intentional) |
| `node --import tsx --test tests/*.test.ts` | **23/23 pass**, 0 failures |
| `npm run check` | Pass (typecheck, lint, tests, marketplace validation) |
| `npm pack --dry-run` | Pass; `karavi-omp-rtl-0.5.0.tgz`, 8 files, 18.6 kB packed, 51.9 kB unpacked |
| `npm publish --dry-run` | Pass; exits 0, warns that login is required; nothing published |
| `node scripts/validate-marketplace.mjs` | Pass; `ok karavi-omp-rtl@karavi-omp 0.5.0 -> .` |
| `omp plugin marketplace add <local copy>` | Pass; marketplace `karavi-omp` added in isolated profile |
| `omp plugin discover karavi-omp` | Pass; listed `karavi-omp-rtl@0.5.0` |
| `omp plugin install --dry-run karavi-omp-rtl@karavi-omp` | Pass; `[dry-run] Would install …` |
| `omp plugin install karavi-omp-rtl@karavi-omp` | Pass; cached at `plugins/cache/plugins/karavi-omp___karavi-omp-rtl___0.5.0` |
| Cached extension import (`node --input-type=module`) | Pass; default export `function`, `formatMixedDirectionMarkdown` exported |
| Cached dependency install | Pass; `bidi-shaper` present in the cache's `node_modules` |
| `omp plugin list --json` (isolated) | Pass; marketplace entry with version 0.5.0 and install path |
| `omp plugin doctor` (isolated) | Pass with expected `package_manifest` warning (marketplace-only profile) |

## Test coverage

`tests/rtl.test.ts` contains the four required samples and the requested edge cases:

| Area | Test |
| --- | --- |
| Persian | Shaping present, output differs from logical input, no marker leakage |
| English | Output identical to input |
| Mixed RTL-first | `یک two سه four پنج six هفت eight نه ten`; Latin words preserved |
| Mixed LTR-first | `one دو three چهار five شش seven هشت nine ده`; Latin words preserved |
| Code | Fenced code with Persian comments and indented code byte-identical |
| Inline code / URLs | `` `npm test` `` and `https://example.com/...` preserved |
| Commands | `git status --short` inside Persian prose preserved |
| Markdown table | Line count, pipe count, delimiter row preserved; cells shaped |
| Punctuation / emphasis | `؟ (آزمون) **مهم**: «…»!` keeps punctuation and emphasis markers |
| Heading | `## Persian` keeps the marker, is shaped, and is not padded |
| JSON | Fenced JSON unchanged |
| ANSI | `\u001B[31m…\u001B[0m` survives exactly once, text shaped |
| Streaming | Every prefix of an ANSI-colored mixed reply does not throw or leak carriers |
| Wrapping | Long repeated Persian paragraph stays within 80 visible cells per line |
| ANSI width | Colored long prose stays within 80 visible cells, so escapes do not inflate width |
| Empty input | Empty and whitespace-only strings stable |
| CRLF | CRLF input produces CRLF output |
| Numbers | `123.45` and `۱۲۳۴` remain contiguous |
| Unicode | Emoji/surrogate pairs preserved |
| Quotes | `> Persian` keeps the marker and is shaped |
| Mode | Orca detection, explicit visual, legacy variable, native default |

The expected output is invariant-based, not a snapshot of shaped glyphs, because Unicode tables and terminal fonts change between `bidi-shaper` versions.

## Not tested

- Orca interactive rendering and `/rtl-read` tab creation: Orca was not driven in this run. The code path is unchanged except for session-entry filtering.
- `install.ps1` / `install.sh` end-to-end against the real global OMP profile. Running them would modify the user's global configuration, which this task forbids. Their underlying command (`omp plugin install <path>` + `omp config set`) was exercised in an isolated profile.
- Linux and macOS execution. CI workflows are configured but have not run.
- npm publication and GitHub release workflows (manual, not triggered).
- Terminal resize behavior in a live TTY (width recomputation is covered by unit behavior only).

## Reproduction

```sh
npm ci
npm run check
npm pack --dry-run
npm publish --dry-run
```

Isolated install:

```sh
omp plugin marketplace add /path/to/Karavi.Omp.RTL
omp plugin install --dry-run karavi-omp-rtl@karavi-omp
omp plugin install karavi-omp-rtl@karavi-omp
omp plugin list --json
```

Use an isolated profile (`PI_CONFIG_DIR`) and remove it afterwards to avoid touching the global OMP state.
