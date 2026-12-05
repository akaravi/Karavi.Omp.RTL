# Release Checklist

Current version: `0.5.0`. Proposed release: `v0.5.0` (pre-1.0 minor). No tag, release, or npm publication was created during this task.

## 1. Version decision

- Package rename (`karavi-opm-rtl` → `karavi-omp-rtl`) is breaking for the old package identifier, but the package was private and unpublished; pre-1.0 SemVer allows a minor bump for this.
- No extension API surface was removed. `/rtl-read` and the legacy environment variables remain.
- Update together: `package.json`, `.omp-plugin/marketplace.json` (`metadata.version` and `plugins[].version`), `CHANGELOG.md`, and the release tag.

## 2. Pre-release gate

```sh
npm ci
npm run check
npm run pack:check
npm publish --dry-run
node scripts/validate-marketplace.mjs
```

- [ ] All checks green
- [ ] `CHANGELOG.md` has the dated release section
- [ ] README English and Persian agree with behavior
- [ ] Catalog and package versions match (validated automatically)
- [ ] Working tree reviewed; no secrets or local paths
- [ ] Isolated OMP install retested

## 3. Commit and tag (requires approval)

```sh
git add -A
git commit -m "release: karavi-omp-rtl 0.5.0"
git tag -a v0.5.0 -m "karavi-omp-rtl 0.5.0"
git push origin main
git push origin v0.5.0
```

Do not run these without explicit approval. This task intentionally stopped before them.

## 4. GitHub release

Preferred: run the **Release** workflow manually with `version=0.5.0` and `publish_npm=false`. It verifies the version, runs the full check, then creates the tag and release with generated notes. The workflow requires the `release` environment; configure required reviewers there.

Manual alternative:

```sh
gh release create v0.5.0 --title "v0.5.0" --generate-notes
```

## 5. NPM publication (optional, requires approval)

A token is not stored in the repository. Options:

1. **Trusted publishing (preferred if configured):** add this repository and workflow as a trusted publisher on npm for `karavi-omp-rtl`, keep `id-token: write`, and run `npm publish --provenance --access public` from the Release workflow.
2. **Token:** add `NPM_TOKEN` as an environment secret on the `release` environment and run the workflow with `publish_npm=true`.

Verify the name is still unclaimed first:

```sh
npm view karavi-omp-rtl version
```

Expected before publication: HTTP 404.

## 6. Post-release verification

- [ ] `omp plugin marketplace add akaravi/Karavi.Omp.RTL` on a clean profile
- [ ] `omp plugin discover karavi-omp` lists 0.5.0
- [ ] `omp plugin install karavi-omp-rtl@karavi-omp` succeeds
- [ ] `omp plugin list --json` shows 0.5.0
- [ ] Persian, Arabic, English, mixed, code, table, ANSI, and streaming replies render correctly
- [ ] `/rtl-read` opens in Orca
- [ ] `omp plugin uninstall karavi-omp-rtl` works
- [ ] If published: `omp plugin install karavi-omp-rtl` installs from npm

## 7. Rollback

- Marketplace: revert the catalog `version`/`source` commit and run `/marketplace update karavi-omp`; users must reinstall or downgrade explicitly.
- npm: `npm deprecate karavi-omp-rtl@0.5.0 "<reason>"`; do not unpublish unless legally required.
- GitHub: delete the release/tag only before announcement; after announcement, ship a patch instead.

## 8. Known release risks

| Risk | Mitigation |
| --- | --- |
| OMP API drift | Pin the tested OMP version in the release notes; CI runs on Node, not a live OMP binary |
| `bidi-shaper` update changes shaping | Dependency is pinned exactly; changing it requires new tests and a release |
| Orca command path differs on Linux/macOS | `/rtl-read` reports failure and leaves rendering unaffected; document the requirement |
| Marketplace cache copies `.git` for `source: "./"` | Size-only overhead; monitor after first public install |
| npm trusted publishing untested | Use token path as fallback; workflow is manual |
