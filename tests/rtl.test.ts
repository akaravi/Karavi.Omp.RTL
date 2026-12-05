import assert from "node:assert/strict";
import test from "node:test";

import { formatMixedDirectionMarkdown, resolveRtlMode } from "../karavi-omp-rtl.ts";

process.env.KARAVI_OMP_RTL_WIDTH = "80";
delete process.env.KARAVI_OPM_RTL_WIDTH;

const PERSIAN = "یک دو سه چهار پنج شش هفت هشت نه ده";
const ENGLISH = "one two three four five six seven eight nine ten";
const MIXED_RTL_FIRST = "یک two سه four پنج six هفت eight نه ten";
const MIXED_LTR_FIRST = "one دو three چهار five شش seven هشت nine ده";

const ANSI = /\u001B(?:\][^\u0007]*(?:\u0007|\u001B\\)|\[[0-?]*[ -/]*[@-~])/gu;
const SHAPED = /[\uFB50-\uFDFF\uFE70-\uFEFC]/u;

/** Visible cell count for assertions; the source module has the production version. */
function visibleWidth(value: string): number {
	let width = 0;
	for (const character of value.replace(ANSI, "")) {
		const codePoint = character.codePointAt(0)!;
		if (/\p{Mark}/u.test(character) || [0x200c, 0x200d, 0x200e, 0x2800].includes(codePoint)
			|| (codePoint >= 0xfe00 && codePoint <= 0xfe0f)) continue;
		width += codePoint >= 0x1100 && (codePoint <= 0x115f || (codePoint >= 0x2e80 && codePoint <= 0xa4cf)) ? 2 : 1;
	}
	return width;
}

test("English-only text is returned unchanged", () => {
	assert.equal(formatMixedDirectionMarkdown(ENGLISH), ENGLISH);
});

test("Persian text is shaped and reordered", () => {
	const output = formatMixedDirectionMarkdown(PERSIAN);
	assert.notEqual(output, PERSIAN);
	assert.match(output, SHAPED);
	assert.doesNotMatch(output, /[\u{F0000}-\u{FFFFD}]/u);
});

test("mixed RTL-first text keeps Latin words and order cues", () => {
	const output = formatMixedDirectionMarkdown(MIXED_RTL_FIRST);
	assert.match(output, SHAPED);
	for (const word of ["two", "four", "six", "eight", "ten"]) assert.ok(output.includes(word), word);
});

test("mixed LTR-first text keeps Latin words and order cues", () => {
	const output = formatMixedDirectionMarkdown(MIXED_LTR_FIRST);
	assert.match(output, SHAPED);
	for (const word of ["one", "three", "five", "seven", "nine"]) assert.ok(output.includes(word), word);
});

test("fenced code and Persian comments inside code are preserved byte for byte", () => {
	const source = ["before", "```ts", `const note = "${PERSIAN}"; // ${PERSIAN}`, "```", "after"].join("\n");
	assert.equal(formatMixedDirectionMarkdown(source), source);
});

test("indented code blocks are preserved", () => {
	const source = `    ${PERSIAN}`;
	assert.equal(formatMixedDirectionMarkdown(source), source);
});

test("inline code and URLs inside Persian prose stay intact", () => {
	const source = `${PERSIAN} \`npm test\` https://example.com/a/b?q=1`;
	const output = formatMixedDirectionMarkdown(source);
	assert.ok(output.includes("`npm test`"));
	assert.ok(output.includes("https://example.com/a/b?q=1"));
});

test("English commands inside Persian prose stay readable", () => {
	const source = `${PERSIAN} git status --short`;
	const output = formatMixedDirectionMarkdown(source);
	assert.ok(output.includes("git status --short"));
});

test("markdown table structure is preserved", () => {
	const source = [`| نام | مقدار |`, `| --- | --- |`, `| ${PERSIAN} | 42 |`].join("\n");
	const output = formatMixedDirectionMarkdown(source);
	const inputLines = source.split("\n");
	const outputLines = output.split("\n");
	assert.equal(outputLines.length, inputLines.length);
	for (let index = 0; index < inputLines.length; index++) {
		assert.equal((outputLines[index].match(/\|/gu) ?? []).length, (inputLines[index].match(/\|/gu) ?? []).length);
	}
	assert.equal(outputLines[1], inputLines[1]);
	assert.match(outputLines[2], SHAPED);
});

test("JSON in a fenced block is untouched", () => {
	const source = ['```json', `{"name":"${PERSIAN}","values":[1,2,3]}`, "```"].join("\n");
	assert.equal(formatMixedDirectionMarkdown(source), source);
});

test("ANSI escapes survive shaping and are not reordered into text", () => {
	const source = `\u001B[31m${PERSIAN}\u001B[0m`;
	const output = formatMixedDirectionMarkdown(source);
	assert.equal(output.match(/\u001B\[31m/gu)?.length, 1);
	assert.equal(output.match(/\u001B\[0m/gu)?.length, 1);
	assert.ok(output.includes("\u001B[31m"));
	assert.ok(output.includes("\u001B[0m"));
	assert.match(output, SHAPED);
});

test("streaming prefixes never throw and never leak ANSI carriers", () => {
	const source = `\u001B[32m${MIXED_RTL_FIRST}\u001B[0m`;
	for (let index = 0; index <= source.length; index++) {
		const output = formatMixedDirectionMarkdown(source.slice(0, index));
		assert.doesNotMatch(output, /[\u{F0000}-\u{FFFFD}]/u);
	}
});

test("long Persian paragraphs wrap within the configured width", () => {
	const source = Array.from({ length: 12 }, () => PERSIAN).join(" ");
	const output = formatMixedDirectionMarkdown(source);
	for (const line of output.split("\n")) {
		const content = line.trimEnd();
		assert.ok(visibleWidth(content) <= 80, `${visibleWidth(content)}: ${content}`);
	}
});

test("empty and whitespace-only input is stable", () => {
	assert.equal(formatMixedDirectionMarkdown(""), "");
	assert.equal(formatMixedDirectionMarkdown("   "), "   ");
});

test("CRLF input keeps CRLF output", () => {
	const source = `${PERSIAN}\r\n${ENGLISH}`;
	const output = formatMixedDirectionMarkdown(source);
	assert.ok(output.includes("\r\n"));
	assert.equal(output.split("\r\n").length, 2);
});

test("Persian and English numbers keep their digit runs", () => {
	const source = `${PERSIAN} 123.45 ۱۲۳۴`;
	const output = formatMixedDirectionMarkdown(source);
	assert.ok(output.includes("123.45"));
	assert.ok(output.includes("۱۲۳۴"));
});

test("emoji and surrogate pairs survive shaping", () => {
	const source = `${PERSIAN} 😀 🎉`;
	const output = formatMixedDirectionMarkdown(source);
	assert.ok(output.includes("😀"));
	assert.ok(output.includes("🎉"));
});

test("punctuation and emphasis survive mixed Persian prose", () => {
	const source = `${PERSIAN}؟ (آزمون) **مهم**: «${PERSIAN}»!`;
	const output = formatMixedDirectionMarkdown(source);
	assert.ok(output.includes("**"));
	assert.ok(output.includes("«"));
	assert.ok(output.includes("»"));
	assert.ok(output.includes("؟"));
	assert.match(output, SHAPED);
});

test("headings are shaped without manual alignment", () => {
	const source = `## ${PERSIAN}`;
	const output = formatMixedDirectionMarkdown(source);
	assert.ok(output.startsWith("## "));
	assert.doesNotMatch(output, /\u2800/u);
	assert.match(output, SHAPED);
});

test("ANSI escapes do not inflate the wrap width", () => {
	const source = `\u001B[36m${Array.from({ length: 12 }, () => PERSIAN).join(" ")}\u001B[0m`;
	const output = formatMixedDirectionMarkdown(source);
	for (const line of output.split("\n")) {
		const content = line.trimEnd();
		assert.ok(visibleWidth(content) <= 80, `${visibleWidth(content)}: ${content}`);
	}
});

test("quoted Persian prose does not crash and stays shaped", () => {
	const source = `> ${PERSIAN}`;
	const output = formatMixedDirectionMarkdown(source);
	assert.ok(output.startsWith(">"));
	assert.match(output, SHAPED);
});

test("resolveRtlMode prefers visual mode in Orca", () => {
	assert.equal(resolveRtlMode({ TERM_PROGRAM: "Orca" }), "visual");
	assert.equal(resolveRtlMode({ ORCA_PANE_KEY: "pane", ORCA_WORKTREE_ID: "tree" }), "visual");
});

test("resolveRtlMode keeps native mode by default and honours explicit visual mode", () => {
	assert.equal(resolveRtlMode({}), "native");
	assert.equal(resolveRtlMode({ KARAVI_OMP_RTL_MODE: "visual" }), "visual");
	assert.equal(resolveRtlMode({ KARAVI_OPM_RTL_MODE: "visual" }), "visual");
	assert.equal(resolveRtlMode({ KARAVI_OMP_RTL_MODE: "native", TERM_PROGRAM: "Orca" }), "visual");
});
