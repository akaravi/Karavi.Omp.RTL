#!/usr/bin/env node
/**
 * Validate the OMP marketplace catalog and its local plugin source.
 *
 * Checks the fields omp requires, then verifies that the catalog points at a
 * real package whose declared extension entries exist and whose version agrees
 * with the catalog. Runs in CI without installing omp.
 */
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = path.join(root, ".omp-plugin", "marketplace.json");
const NAME = /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,62}[A-Za-z0-9])?$/;

const readJson = async file => JSON.parse(await readFile(file, "utf8"));

const catalog = await readJson(catalogPath);
assert.equal(typeof catalog.name, "string", "catalog.name is required");
assert.match(catalog.name, NAME, "catalog.name must be 1-64 ASCII letters, digits, hyphens, or dots");
assert.equal(typeof catalog.owner?.name, "string", "catalog.owner.name is required");
assert.ok(Array.isArray(catalog.plugins) && catalog.plugins.length > 0, "catalog.plugins must be a non-empty array");

const seen = new Set();
for (const entry of catalog.plugins) {
	assert.equal(typeof entry.name, "string", "plugin.name is required");
	assert.match(entry.name, NAME, `plugin.name is invalid: ${entry.name}`);
	assert.ok(!seen.has(entry.name.toLowerCase()), `duplicate plugin name: ${entry.name}`);
	seen.add(entry.name.toLowerCase());
	assert.equal(typeof entry.source, "string", `plugin.source must be a local path string: ${entry.name}`);
	assert.ok(entry.source === "./" || entry.source.startsWith("./"), `plugin.source must start with ./: ${entry.name}`);

	const pluginRoot = path.resolve(root, entry.source);
	const manifest = await readJson(path.join(pluginRoot, "package.json"));
	for (const extension of manifest.omp?.extensions ?? []) {
		const extensionPath = path.resolve(pluginRoot, extension);
		assert.ok(extensionPath.startsWith(pluginRoot + path.sep), `extension escapes plugin root: ${extension}`);
		const info = await stat(extensionPath).catch(() => undefined);
		assert.ok(info?.isFile(), `missing extension entry: ${extension}`);
	}
	assert.ok((manifest.omp?.extensions?.length ?? 0) > 0, `package.json has no omp.extensions: ${entry.name}`);
	assert.notEqual(manifest.private, true, `package.json must not be private for publication: ${entry.name}`);
	assert.equal(manifest.version, entry.version, `version mismatch between package.json and catalog: ${entry.name}`);
	assert.equal(manifest.version, catalog.metadata?.version, `metadata.version mismatch: ${entry.name}`);
	assert.ok((manifest.files ?? []).some(file => file === "karavi-omp-rtl.ts"), "package files must include the extension");
	console.log(`ok ${entry.name}@${catalog.name} ${manifest.version} -> ${path.relative(root, pluginRoot) || "."}`);
}

console.log(`validated ${catalog.plugins.length} plugin(s) in marketplace ${catalog.name}`);
