# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.5.x | Yes |
| ≤ 0.4.x | No; upgrade to 0.5.x |

## Reporting a vulnerability

Report privately through GitHub Security Advisories:

<https://github.com/akaravi/Karavi.Omp.RTL/security/advisories/new>

If that is unavailable, contact the maintainer through the GitHub profile <https://github.com/akaravi>. Do not include credentials, session transcripts, or customer data in a public issue.

Please include:

- affected version and host (OMP version, OS, terminal/Orca);
- a minimal reproduction;
- observed impact;
- any suggested fix.

Expect an initial response within seven days. This is a volunteer project; there is no paid bounty or guaranteed SLA.

## Trust model

This is an OMP extension, not a sandbox. OMP loads it in-process with the permissions of the running agent. Install it only from a source you trust.

What the extension does at runtime:

- Registers one slash command (`/rtl-read`) and one assistant text renderer.
- Reads `TERM_PROGRAM`, `ORCA_PANE_KEY`, `ORCA_WORKTREE_ID`, `COLUMNS`, and the documented `KARAVI_OMP_RTL_*` / `KARAVI_OPM_RTL_*` variables.
- Sets an extension label and renders Markdown; it does not write files, read project files, or execute shell commands.
- `/rtl-read` binds an HTTP server to `127.0.0.1` on an ephemeral port, serves one random path, and closes after 60 seconds. It escapes reply text before inserting it into HTML. It invokes `orca tab create --url <loopback URL>` as an argument array, never through a shell.

The `/rtl-read` page is HTML generated from assistant output. It is served only on loopback under an unguessable path, but any local process that learns the URL during the 60-second window can read the reply. Do not use the reading view for secrets.

## Supply chain

- One runtime dependency: `bidi-shaper` (MIT), pinned to `0.1.2` in `package-lock.json`.
- Dev dependencies are used only for tests, linting, and type checking; they ship in the repository, not the npm tarball.
- Release automation uses a manual GitHub Actions trigger and a repository secret for npm. No secrets belong in source files.
