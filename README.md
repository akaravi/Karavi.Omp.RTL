# karavi-omp-rtl

Display-only Persian and Arabic RTL rendering for [Oh My Pi (OMP)](https://github.com/can1357/oh-my-pi), with automatic Orca detection and a Persian reading view.

[فارسی](README.fa.md) · [Changelog](CHANGELOG.md) · [Marketplace](https://github.com/akaravi/Karavi.Omp.RTL)

## The problem

OMP's interactive transcript is drawn in a terminal or in Orca's xterm.js pane. Neither runs the Unicode Bidirectional Algorithm (UAX #9) on the model's Markdown, so Persian and Arabic replies arrive as disconnected, out-of-order glyphs. Plain English and fenced code look correct, which makes the failure look random.

This extension fixes the **display** of assistant replies. It never rewrites the session, exports, model context, clipboard, or the user's input.

## Features

- Shaped Persian and Arabic prose in visual order for terminals that do not implement BiDi.
- English, fenced code, indented code, inline code, URLs, and Markdown table structure preserved.
- ANSI SGR/OSC sequences masked during shaping so colors and cursor controls are neither reversed nor counted as visible width.
- Right-aligned Persian paragraphs wrapped to the terminal width; headings, block quotes, lists, and table cells keep their structure.
- Automatic visual mode inside Orca (`TERM_PROGRAM=Orca` or Orca pane/worktree identifiers); native mode everywhere else.
- `/rtl-read` opens the latest assistant reply in a local Orca tab with a Persian font picker.
- Streaming-safe: the renderer is called with the partial reply and stays display-only.

## Requirements

- OMP with extension renderers (`extensionRenderers.assistantText`).
- `bidi-shaper` is installed with the plugin; no system shaping engine is needed.
- Orca is optional and only needed for `/rtl-read`.

Tested locally with OMP **19.4.4** on **Windows 11** and Node **26.13.1**. The CI workflow also runs on Ubuntu and macOS; see [Supported environments](#supported-environments) for what has actually been exercised.

## Installation

### From the OMP marketplace (recommended)

```sh
omp plugin marketplace add akaravi/Karavi.Omp.RTL
omp plugin install karavi-omp-rtl@karavi-omp
omp config set extensionRenderers.assistantText true
```

Restart OMP. Inside a session you can use the slash-command form instead:

```text
/marketplace add akaravi/Karavi.Omp.RTL
/marketplace install karavi-omp-rtl@karavi-omp
```

OMP has no central plugin store: a marketplace is a Git repository containing `.omp-plugin/marketplace.json`. This repository publishes its own catalog, so the two commands above are the official discovery path.

### From Git

```sh
omp plugin install https://github.com/akaravi/Karavi.Omp.RTL.git
omp config set extensionRenderers.assistantText true
```

After the `v0.5.0` tag is published, `github:akaravi/Karavi.Omp.RTL#v0.5.0` pins the release.

### From a local clone

```sh
git clone https://github.com/akaravi/Karavi.Omp.RTL.git
cd Karavi.Omp.RTL
npm install --omit=dev
```

PowerShell:

```powershell
.\install.ps1
```

POSIX shells:

```sh
./install.sh
```

Both scripts link the package with `omp plugin install <path>`, enable assistant text renderers, remove an outdated `karavi-opm-rtl` link if present, and back up a legacy standalone extension file before it can load twice.

### From npm

Not yet published. The package name `karavi-omp-rtl` is available on npm, and `npm publish --dry-run` is part of release validation, but no npm release exists. Do not run `omp plugin install karavi-omp-rtl` until a release is published.

## Configuration

| Setting | Default | Values | Effect |
| --- | --- | --- | --- |
| `KARAVI_OMP_RTL_MODE` | auto | `native`, `visual` | Forces visual shaping outside Orca. Orca always uses `visual`. |
| `KARAVI_OMP_RTL_WIDTH` | terminal width − 4, max 240 | integer ≥ 20 | Width used to wrap and right-align Persian paragraphs. |
| `KARAVI_OMP_RTL_FONT` | `Tahoma` | `Tahoma`, `Arial`, `Segoe UI`, `Traditional Arabic` | Default font in the `/rtl-read` page. |
| `KARAVI_OPM_RTL_MODE`, `KARAVI_OPM_RTL_WIDTH`, `KARAVI_OPM_RTL_FONT` | — | same | Legacy aliases kept for 0.4.x users. |

Set the renderer toggle once:

```sh
omp config set extensionRenderers.assistantText true
```

Without it the extension loads but OMP never calls the assistant text renderer.

## Usage

Ask a question in Persian, Arabic, or a mix of Persian/Arabic and English. The reply is displayed in visual order; the stored reply stays logical.

```text
/rtl-read
```

opens the latest assistant reply in an Orca tab as HTML with `dir="rtl"` applied per line and a font picker. The page is served on `127.0.0.1` under a random single-use path and the server closes after 60 seconds. Orca must expose the `orca` command.

Example mixed reply:

```text
یک two سه four پنج six هفت eight نه ten
```

Latin runs, numbers, inline code, and URLs keep their left-to-right order while the paragraph flows right-to-left.

## Supported environments

| Environment | Status |
| --- | --- |
| Windows 11 + OMP 19.4.4 + PowerShell | Tested in this release |
| Node 26.13.1 test suite | Tested in this release |
| Ubuntu / macOS CI runners | Workflow configured; not executed in this release |
| Orca xterm.js pane | Existing design target; interactive rendering was not re-tested in this release |
| OMP in a terminal with native BiDi | Expected to work in `native` mode; not re-tested |
| Other OMP versions | Expected, not verified; the API used is the documented `ExtensionAPI` |

## Troubleshooting

**Nothing changes in the transcript.** Confirm `omp config get extensionRenderers.assistantText` returns `true`, then run `omp plugin list` and restart OMP. Extension code is only loaded at startup.

**Text is still reversed in Orca.** Confirm `TERM_PROGRAM=Orca` or both `ORCA_PANE_KEY` and `ORCA_WORKTREE_ID` are set in the OMP process, or set `KARAVI_OMP_RTL_MODE=visual`.

**English lines are being reshaped.** That should not happen; report it with the exact Markdown and the OMP version. Fenced and indented code are intentionally passed through untouched.

**`/rtl-read` reports that Orca could not be opened.** The command needs `orca` on `PATH` and permission to create a tab. The transcript rendering does not depend on it.

**Alignment is too narrow or too wide.** Set `KARAVI_OMP_RTL_WIDTH` to the message pane width. Width is recomputed on every render, so terminal resizes are picked up without a restart.

**Old plugin still active.** Remove the 0.4.x install once:

```sh
omp plugin uninstall karavi-opm-rtl
```

## Uninstall

```sh
omp plugin uninstall karavi-omp-rtl
```

If installed from the marketplace, `omp plugin uninstall karavi-omp-rtl@karavi-omp` also works. The renderer setting can stay enabled; it only controls whether OMP asks for extension text renderers.

## Development

```sh
npm install
npm run check        # typecheck + lint + tests + marketplace validation
npm run pack:check   # npm pack --dry-run
```

Load the extension without a global install:

```sh
omp --no-extensions -e ./karavi-omp-rtl.ts
```

Tests use Node's built-in test runner through `tsx`. The RTL expectations are invariant-based (shaping present, Latin/URL/code preserved, width bounded) rather than snapshots of a particular font or Unicode table version.

## Known limitations

- Display only. Input composition, the transcript's stored text, exports, and clipboard content are not changed.
- Manual alignment covers simple prose and list items. Headings, block quotes, and table cells are shaped but not re-aligned.
- A single unbreakable token longer than the configured width is not split.
- ANSI sequences are preserved, but deeply nested terminal hyperlinks or unusual two-byte escape sequences are not modeled.
- `/rtl-read` depends on Orca; the transcript renderer does not.
- Visual shaping is lossy by definition: the rendered string is not the logical string. Do not copy it back into a prompt or file.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
