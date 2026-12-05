# OMP Marketplace Requirements

Research date: 2026-12-05. Everything below is taken from the official Oh My Pi documentation and source at that date; no Claude Code or Pi behavior is assumed unless OMP documents compatibility.

## Sources inspected

| Source | What it establishes |
| --- | --- |
| <https://github.com/can1357/oh-my-pi/blob/main/docs/marketplace.md> | Catalog format, source types, scopes, commands, on-disk layout, naming rules |
| <https://github.com/can1357/oh-my-pi/blob/main/docs/skills/authoring-marketplaces.md> | Authoring workflow and minimum viable marketplace |
| <https://github.com/can1357/oh-my-pi/blob/main/docs/skills/authoring-extensions.md> | `ExtensionAPI`, `package.json#omp.extensions`, plugin structure |
| <https://github.com/can1357/oh-my-pi/blob/main/docs/extension-loading.md> | Load order, manifest resolution, `.ts` entry rules, failure isolation |
| <https://github.com/can1357/oh-my-pi/blob/main/docs/plugin-manager-installer-plumbing.md> | npm/git/link install flow, lockfile, enablement |
| <https://omp.sh/docs/plugins> (canonical for `/docs/marketplace`) | User-facing commands; "omp has no central store" |
| <https://omp.sh/docs/extension-authoring> | Publish through a marketplace or install from Git |
| `packages/coding-agent/src/extensibility/plugins/marketplace/cache.ts` | Marketplace cache layout and dependency install arguments |
| `packages/coding-agent/src/extensibility/plugins/marketplace/manager.ts` | `installPlugin` registry, symlink, and version resolution |
| `packages/coding-agent/src/extensibility/extensions/render-types.ts` | `AssistantTextRenderer` context (`text`, `streaming`, `message`) |

Cloned source: `can1357/oh-my-pi` `main`, shallow clone, installed CLI reports `omp/19.4.4`.

## Is there a centralized marketplace?

No. The official plugin documentation states:

> omp has no central store. `/marketplace discover` searches only the catalogs you added. Get a marketplace source from the publisher's own site or repository.

There is therefore no registry repository, catalog PR queue, approval board, or official listing URL to submit to. The officially supported discovery mechanism is a **publisher-owned Git repository** containing a catalog file that users add themselves. An optional community catalog (for example `srobroek/omp-plugins`) exists but is explicitly frozen/archived as of 2026-11-20 and is not official.

## Required marketplace shape

- Repository root contains `.omp-plugin/marketplace.json` (preferred for OMP-only catalogs).
- `.claude-plugin/marketplace.json` is the Claude Code-compatible fallback; a repository may ship both.
- Top-level required fields: `name` (1–64 ASCII letters, digits, hyphens, dots; start/end alphanumeric), `owner.name`, `plugins` (non-empty array).
- Optional top-level: `metadata.description`, `metadata.version`, `metadata.pluginRoot`, `$schema`.
- Plugin entry required: `name`, `source`. Optional: `description`, `version`, `author`, `homepage`, `repository`, `license`, `keywords`, `tags`, `category`, `strict`, metadata-only `commands`/`agents`/`hooks`/`mcpServers`.
- Source may be `./relative`, bare name under `pluginRoot`, `{source:"url"}`, `{source:"github"}`, `{source:"git-subdir"}`, or `{source:"npm"}`. **npm sources parse but installation currently rejects them** (`npm plugin sources are not yet supported`).
- Names must not collide case-insensitively; plugin IDs (`name@marketplace`) are capped at 128 characters.

## Required plugin shape for an extension

- `package.json` with `"omp": { "extensions": ["./entry.ts"] }` (legacy `pi` key accepted).
- Entry must resolve to a file, or a directory with `index.ts`/`index.js`, and default-export a factory function.
- `package.json#version` is the authoritative plugin version; marketplace version resolution tries catalog `version`, `.claude-plugin/plugin.json`, root `plugin.json`, `package.json`, then a 7-character SHA or `0.0.0`.
- Marketplace installation copies the plugin source into a version-keyed cache, runs `bun install --production --ignore-scripts` when `dependencies` exist, symlinks the cache into the scope's `node_modules`, and records it in `omp-plugins.lock.json`.
- Extension code is loaded in-process and is **not sandboxed**. There is no review or signing step.

## Commands verified against the installed CLI

| Command | Verified behavior |
| --- | --- |
| `omp plugin marketplace add <source>` | Added a local marketplace directory |
| `omp plugin discover <marketplace>` | Listed `karavi-omp-rtl@0.5.0` with description |
| `omp plugin install --dry-run name@marketplace` | Printed `[dry-run] Would install …` without mutation |
| `omp plugin install name@marketplace` | Cached, installed dependencies, symlinked, registered |
| `omp plugin list --json` | Returned the `marketplace` entry with `installPath` and version |
| `omp config set extensionRenderers.assistantText true` | Accepted; `omp config get` returns `true` on the host |
| `omp plugin doctor` | Ran; reported plugin dir and `node_modules` health |

Not verified in this task: `omp plugin marketplace update`, `upgrade`, `uninstall` for this plugin, and TUI `/marketplace` commands. Their syntax is documented but was not exercised.

## NPM requirement

NPM publication is **optional** for OMP discovery and installation:

- Marketplace installs use Git/local sources and their own cache + Bun dependency install.
- Direct install supports Git URLs and bare npm specs (`omp plugin install <pkg>`), so npm is one available carrier, not a prerequisite.
- `omp.sh/docs/extension-authoring` recommends Git or a marketplace; npm is not required.
- The package is not currently published. `karavi-omp-rtl` is unclaimed on the public npm registry (HTTP 404 for both `karavi-omp-rtl` and the old `karavi-opm-rtl`).

## Compatibility notes

- OMP reads the Claude Code marketplace schema shape, not Claude Code's execution model. A Claude Code catalog can be consumed, but `omp.extensions` is OMP-specific and is what loads this TypeScript module.
- Extensions must not call runtime actions during module evaluation; this plugin only registers handlers.
- `md`/Markdown rendering is display-only: `registerAssistantTextRenderer` receives `{ message, contentIndex, text, streaming }` and its return value is drawn instead of the stored text. The session, exports, and model context keep the logical text.
