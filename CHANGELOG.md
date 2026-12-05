# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [0.5.0] - 2026-12-05

### Added

- OMP marketplace catalog at `.omp-plugin/marketplace.json` (`karavi-omp-rtl@karavi-omp`).
- Public npm package metadata: repository, homepage, bugs, keywords, license, engines, files, and publish scripts.
- ANSI-aware shaping: SGR/OSC sequences are masked during BiDi reordering and excluded from width calculations.
- Automated tests for Persian, English, both mixed directions, punctuation, URLs, inline code, commands, code blocks, JSON, Markdown tables, ANSI output, streaming prefixes, wrapping, empty input, CRLF, numbers, and emoji.
- `npm run check` (typecheck, lint, tests, marketplace validation) and `npm run pack:check`.
- GitHub Actions CI for Windows, Linux, and macOS plus a manual release workflow.
- English README, Persian README, CONTRIBUTING, SECURITY, and marketplace readiness reports.

### Changed

- Package and plugin name normalized from `karavi-opm-rtl` to `karavi-omp-rtl`; source file renamed to `karavi-omp-rtl.ts`.
- Configuration variables now use `KARAVI_OMP_RTL_*`. The old `KARAVI_OPM_RTL_*` names remain supported as aliases.
- Installation scripts accept both the new and legacy package names and back up a legacy standalone extension before linking.
- `/rtl-read` now selects only `type: "message"` branch entries and tolerates a missing session type field.

### Fixed

- ANSI color sequences inside RTL prose were reordered and counted as visible cells.
- The renderer no longer assumes every session branch entry has a `message` object.

## [0.4.3] - 2026-12-04

### Added

- Display-only assistant text renderer using Unicode BiDi and Arabic shaping through `bidi-shaper`.
- Orca detection with visual mode and native mode elsewhere.
- Right-aligned, width-aware Persian prose wrapping with fenced code, headings, quotes, lists, and table cells preserved.
- `/rtl-read` Orca reading view with a Persian font picker.

