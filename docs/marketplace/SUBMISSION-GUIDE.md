# Submission Guide

## Finding: there is no central registry to submit to

OMP's official documentation is explicit:

> omp has no central store. `/marketplace discover` searches only the catalogs you added. Get a marketplace source from the publisher's own site or repository.

The supported discovery mechanism is therefore **self-publication**:

1. Publish a Git repository containing `.omp-plugin/marketplace.json`.
2. Tell users the `owner/repo` string.
3. Users add that marketplace and install the plugin by `name@marketplace`.

No GitHub issue, pull request, approval form, or registry account is required. This repository already contains the catalog, so the submission work is documentation and release, not an external registration.

Official references:

- <https://github.com/can1357/oh-my-pi/blob/main/docs/marketplace.md>
- <https://github.com/can1357/oh-my-pi/blob/main/docs/skills/authoring-marketplaces.md>
- <https://omp.sh/docs/plugins>

## What users will run

```sh
omp plugin marketplace add akaravi/Karavi.Omp.RTL
omp plugin install karavi-omp-rtl@karavi-omp
omp config set extensionRenderers.assistantText true
```

Restart OMP. The plugin ID is `karavi-omp-rtl@karavi-omp`.

Git-only alternative (no marketplace):

```sh
omp plugin install https://github.com/akaravi/Karavi.Omp.RTL.git
omp config set extensionRenderers.assistantText true
```

## Pre-submission checklist

- [x] Catalog at `.omp-plugin/marketplace.json`
- [x] Required fields: `name`, `owner.name`, `plugins`
- [x] Plugin `source` resolves inside the repository
- [x] `package.json#omp.extensions` points at an existing entry
- [x] Catalog, package, and changelog versions agree (0.5.0)
- [x] Marketplace validation script passes
- [x] Isolated install, discovery, dry-run, real install, and cache dependency install verified
- [x] README documents the marketplace and Git commands
- [x] License present and declared
- [ ] Commit and push the release commit (requires approval)
- [ ] Create tag `v0.5.0` and GitHub release (requires approval)
- [ ] Publish to npm (optional, requires approval)
- [ ] Announce the marketplace source in the repository description/social preview

## Post-publication verification

On a clean machine or profile:

```sh
omp plugin marketplace add akaravi/Karavi.Omp.RTL
omp plugin discover karavi-omp
omp plugin install karavi-omp-rtl@karavi-omp
omp plugin list --json
```

Then start a session, confirm `extensionRenderers.assistantText=true`, ask a Persian question, and run `/rtl-read` in Orca.

## If a central registry appears later

Watch <https://github.com/can1357/oh-my-pi> and <https://omp.sh/docs/plugins>. If OMP introduces an official catalog repository, the plugin entry prepared here can be copied into its `plugins` array; no code changes are expected. Until then, do not open an unsolicited pull request against the OMP repository for listing purposes.

## Community catalogs

Third-party catalogs exist but are not official. `srobroek/omp-plugins` was archived/frozen on 2026-11-20. Listing there requires maintainer approval and may be pointless while it is read-only. Do not submit anywhere without explicit approval.
