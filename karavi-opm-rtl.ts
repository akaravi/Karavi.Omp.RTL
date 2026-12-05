import { analyze, detectDirection } from "bidi-shaper";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";

const RTL_SCRIPT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;
const RTL_LETTER = /(?=\p{Letter})[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;
const CODE_FENCE = /^\s{0,3}(```+|~~~+)/;
const CODE_SPAN = /^\s{4,}\S/u;
const LIST_PREFIX = /^(\s*(?:[-+*]\s+\[[ xX]\]\s+|[-+*]\s+|\d+[.)]\s+|>\s*|#{1,6}\s+))/u;
// Braille Pattern Blank occupies a cell and survives whitespace trimming.
const ALIGNMENT_CELL = "\u2800";

export type RtlMode = "native" | "visual";

type OmpEnvironment = Record<string, string | undefined>;

/** Use visual ordering only in a host whose terminal is known to lack BiDi. */
export function resolveRtlMode(env: OmpEnvironment): RtlMode {
	const termProgram = env.TERM_PROGRAM?.trim().toLowerCase();
	const isOrca = termProgram === "orca"
		|| Boolean(env.ORCA_PANE_KEY && env.ORCA_WORKTREE_ID);
	if (isOrca) return "visual";

	return env.KARAVI_OPM_RTL_MODE?.trim().toLowerCase() === "visual"
		? "visual"
		: "native";
}

/** Convert RTL prose to visual order for left-to-right-only terminal hosts. */
function transformRtlSegment(segment: string, direction: "rtl" | "auto" = RTL_LETTER.test(segment) ? "rtl" : "auto"): string {
	if (!RTL_SCRIPT.test(segment)) return segment;
	const tokens = new Map<number, string>();
	let logicalIndex = 0;
	let end = 0;
	const markup = /(`+)([^`\n]+)\1|\[([^\]\n]+)\]\(([^)\n]+)\)|(\*\*\*|\*\*|__|~~|\*|_)(?=\S)([^\n]+?)\5|https?:\/\/[^\s<>]+|(?:[A-Za-z]:[\\/]|\.{0,2}\/)[^\s<>]+/gu;
	const masked = segment.replace(markup, (raw, ticks, code, label, url, emphasis, body, offset: number) => {
		logicalIndex += Array.from(segment.slice(end, offset)).length;
		end = offset + raw.length;
		const visible = code ?? label ?? body ?? raw;
		const direction = ticks ? "ltr" : detectDirection(visible);
		const rendered = label !== undefined ? `[${transformRtlSegment(label)}](${url})`
			: emphasis ? `${emphasis}${transformRtlSegment(body)}${emphasis}` : raw;
		tokens.set(logicalIndex++, rendered);
		// One representative character per span. The index map restores the entire span.
		return direction === "rtl" ? "א" : direction === "ltr" ? "A" : "\uFFFC";
	});
	const visual = analyze(masked, { direction });
	// The host can paint adjacent cells as one browser text run. Separate already
	// shaped RTL glyphs so browser BiDi cannot reverse that visual run a second time.
	return Array.from(visual.text, (glyph, index) => tokens.get(visual.visualToLogical[index])
		?? (/^[\uFB50-\uFDFF\uFE70-\uFEFC]$/u.test(glyph) ? `\u200e${glyph}\u200e` : glyph)).join("");
}

/** Count terminal cells, not UTF-16 code units, for right-alignment padding. */
function terminalWidth(value: string): number {
	let width = 0;
	for (const character of value) {
		const codePoint = character.codePointAt(0)!;
		if (/\p{Mark}/u.test(character) || codePoint === 0x200c || codePoint === 0x200d || codePoint === 0x200e
			|| (codePoint >= 0xfe00 && codePoint <= 0xfe0f)
			|| (codePoint >= 0xe0100 && codePoint <= 0xe01ef)) continue;
		const isWide = codePoint >= 0x1100 && (
			codePoint <= 0x115f
			|| codePoint === 0x2329 || codePoint === 0x232a
			|| (codePoint >= 0x2e80 && codePoint <= 0xa4cf && codePoint !== 0x303f)
			|| (codePoint >= 0xac00 && codePoint <= 0xd7a3)
			|| (codePoint >= 0xf900 && codePoint <= 0xfaff)
			|| (codePoint >= 0xfe10 && codePoint <= 0xfe19)
			|| (codePoint >= 0xfe30 && codePoint <= 0xfe6f)
			|| (codePoint >= 0xff00 && codePoint <= 0xff60)
			|| (codePoint >= 0xffe0 && codePoint <= 0xffe6)
			|| (codePoint >= 0x1f300 && codePoint <= 0x1faff)
			|| (codePoint >= 0x20000 && codePoint <= 0x3fffd)
		);
		width += isWide ? 2 : 1;
	}
	return width;
}

function getRtlColumnWidth(): number {
	const configured = Number(process.env.KARAVI_OPM_RTL_WIDTH);
	const columns = process.stdout.columns || Number(process.env.COLUMNS);
	const available = Number.isFinite(columns) && columns > 4 ? Math.floor(columns) - 4 : undefined;
	const requested = Number.isFinite(configured) && configured >= 20 ? Math.floor(configured) : undefined;
	return Math.min(available ?? 240, requested ?? available ?? 96, 240);
}

function isAlignableProse(line: string): boolean {
	return !/^\s*(?:#{1,6}\s|>\s?)/u.test(line) && !line.includes("|");
}

function visibleMarkdownWidth(value: string): number {
	return terminalWidth(value.replace(/(`+)([^`]+)\1|\[([^\]]+)\]\([^)]+\)/gu,
		(_raw, _ticks, code, label) => code ?? label).replace(/\*\*|__|~~/gu, ""));
}

function wrapWords(text: string, width: number): string[] {
	const words = text.match(/(?:(`+)[^`\n]+\1|\[[^\]\n]+\]\([^)\n]+\)|(\*\*\*|\*\*|__|~~|\*|_)(?=\S)[^\n]+?\2|\S)+/gu) ?? [];
	const lines: string[] = [];
	let current = "";
	for (const word of words) {
		const candidate = current ? `${current} ${word}` : word;
		if (current && visibleMarkdownWidth(candidate) > width) {
			lines.push(current);
			current = word;
		} else {
			current = candidate;
		}
	}
	if (current) lines.push(current);
	return lines;
}

/** Hard-wrap simple prose before shaping, then pad each visual line to the right edge. */
function formatAlignedProse(line: string, width: number): string {
	const prefix = line.match(LIST_PREFIX)?.[0] ?? "";
	const prefixWidth = terminalWidth(prefix);
	const available = Math.max(1, width - prefixWidth);
	const body = line.slice(prefix.length);
	const direction = RTL_LETTER.test(body) ? "rtl" : "auto";
	const lines = wrapWords(body, available);
	return lines.map((chunk, index) => {
		const visual = transformRtlSegment(chunk, direction);
		const marker = index === 0 ? prefix : " ".repeat(prefixWidth);
		return `${marker}${ALIGNMENT_CELL.repeat(Math.max(0, available - visibleMarkdownWidth(visual)))}${visual}`;
	}).join("  \n");
}

function transformCell(cell: string): string {
	if (/^\s*:?-{3,}:?\s*$/u.test(cell)) return cell;
	const prefix = cell.match(LIST_PREFIX)?.[0] ?? "";
	return prefix + transformRtlSegment(cell.slice(prefix.length));
}

function transformLine(line: string): string {
	if (!RTL_SCRIPT.test(line)) return line;
	if (line.includes("|")) {
		const hasOuterPipes = /^\s*\|/u.test(line) && /\|\s*$/u.test(line);
		const cells = line.split("|");
		return cells.map((cell, index) => {
			const emptyOuterCell = hasOuterPipes
				&& (index === 0 || index === cells.length - 1)
				&& cell.trim() === "";
			return emptyOuterCell ? cell : transformCell(cell);
		}).join("|");
	}

	const prefix = line.match(LIST_PREFIX)?.[0] ?? "";
	return prefix + transformRtlSegment(line.slice(prefix.length));
}

/** Transform only RTL lines; English lines and fenced code are preserved. */
export function formatMixedDirectionMarkdown(markdown: string): string {
	let fence: string | undefined;
	const rtlWidth = getRtlColumnWidth();
	const sourceLines = markdown.split(/\r?\n/u);
	const rtlProse = new Set<number>();
	const lines = sourceLines.map((line, index) => {
		const fenceMatch = line.match(CODE_FENCE);
		if (fenceMatch) {
			const marker = fenceMatch[1];
			if (!fence) fence = marker;
			else if (fence[0] === marker[0] && marker.length >= fence.length
				&& line.slice(fenceMatch[0].length).trim() === "") fence = undefined;
			return line;
		}
		if (fence || CODE_SPAN.test(line)) return line;
		if (RTL_LETTER.test(line) && isAlignableProse(line)) {
			if (!LIST_PREFIX.test(line)) rtlProse.add(index);
			return formatAlignedProse(line, rtlWidth);
		}
		return transformLine(line);
	});
	return lines.map((line, index) => {
		if (!rtlProse.has(index) && !rtlProse.has(index + 1)) return line;
		const next = sourceLines[index + 1];
		const current = sourceLines[index];
		if (!current.trim() || !next?.trim() || LIST_PREFIX.test(current) || LIST_PREFIX.test(next)
			|| CODE_FENCE.test(current) || CODE_FENCE.test(next) || CODE_SPAN.test(current) || CODE_SPAN.test(next)
			|| /^(?:\s*[-=]{3,}|\s*\|)/u.test(next) || /(?: {2,}|\\)$/u.test(line)) return line;
		return `${line}  `;
	}).join(markdown.includes("\r\n") ? "\r\n" : "\n");
}

type OmpExtensionApi = {
	registerCommand: (name: string, command: { description: string; handler: (args: string, ctx: {
		sessionManager: { getBranch(): Array<{ message?: { role: string; content: Array<{ type: string; text?: string }> } }> };
		ui: { notify(message: string, level: string): void };
	}) => Promise<void> }) => void;
	setLabel?: (label: string) => void;
	registerAssistantTextRenderer: (renderer: (args: { text: string }) => string | undefined) => void;
};

export default function karaviOpmRtl(pi: OmpExtensionApi): void {
	pi.setLabel?.("karavi-opm-rtl");
	const mode = resolveRtlMode(process.env);
	pi.registerCommand("rtl-read", {
		description: "خواندن آخرین پاسخ در نمای فارسی Orca",
		async handler(_args, ctx) {
			const reply = ctx.sessionManager.getBranch().map(entry => entry.message).reverse()
				.find(message => message?.role === "assistant" && Array.isArray(message.content)
					&& message.content.some(part => part.type === "text" && part.text));
			if (!reply) return ctx.ui.notify("پاسخی برای نمایش پیدا نشد.", "info");
			const source = reply.content.filter(part => part.type === "text").map(part => part.text).join("\n");
			const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
			let fence = "";
			const rows = source.split(/\r?\n/).map(line => {
				const marker = line.match(CODE_FENCE)?.[1];
				const code = Boolean(fence || marker);
				if (marker && !fence) fence = marker;
				else if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = "";
				return '<div dir="' + (!code && RTL_LETTER.test(line) ? "rtl" : "ltr") + '">' + (escape(line) || "<br>") + "</div>";
			}).join("");
			const fonts = ["Tahoma", "Arial", "Segoe UI", "Traditional Arabic"];
			const preferred = _args?.trim() || process.env.KARAVI_OPM_RTL_FONT || "Tahoma";
			const options = fonts.map(font => '<option' + (font.toLowerCase() === preferred.toLowerCase() ? ' selected' : '') + '>' + font + '</option>').join("");
			const page = '<!doctype html><html lang="fa"><meta charset="utf-8"><title>پاسخ OMP</title>'
				+ '<style>:root{color-scheme:light dark}body{max-width:80ch;margin:2rem auto;padding:0 1rem;font:18px/1.9 Tahoma,sans-serif}main div{white-space:pre-wrap;overflow-wrap:anywhere}</style>'
				+ '<header dir="rtl"><label>فونت متن <select id="font">' + options + '</select></label></header><main>' + rows + '</main>'
				+ '<script>const picker=document.querySelector("#font");function apply(){document.querySelector("main").style.fontFamily=picker.value+", sans-serif"}picker.addEventListener("change",apply);apply()</script></html>';
			const path = "/" + randomUUID();
			const server = createServer((req, res) => {
				if (req.url !== path) { res.writeHead(404).end(); return; }
				res.writeHead(200, {"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}).end(page);
			});
			try {
				await new Promise<void>((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
				const address = server.address();
				if (!address || typeof address === "string") throw new Error("Missing port");
				await new Promise<void>((resolve, reject) => execFile("orca", ["tab", "create", "--url",
					"http://127.0.0.1:" + address.port + path], { windowsHide: true, timeout: 15000 }, error => error ? reject(error) : resolve()));
				setTimeout(() => server.close(), 60000).unref();
			} catch {
				server.close();
				ctx.ui.notify("باز کردن نمای فارسی در Orca ممکن نشد.", "error");
			}
		},
	});
	pi.registerAssistantTextRenderer(({ text }) => {
		if (mode === "native" || !RTL_SCRIPT.test(text)) return undefined;
		return formatMixedDirectionMarkdown(text);
	});
}
