import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { portfolio } from "./portfolio.mjs";

test("only reachable features and technologies affect the public card", (t) => {
	const root = mkdtempSync(join(tmpdir(), "portfolio-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const put = (path, text) => {
		const file = join(root, path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, text);
	};

	put("preview.js", "");
	const basic =
		'<html><script src="./preview.js"></script><h1>Support</h1></html>';
	put("index.html", basic);
	const before = portfolio(root);
	assert.ok(!before.techStack.includes("Recharts"));
	assert.ok(!before.summary.includes("download the sample conversation"));
	put(
		"preview.js",
		'import { Chart } from "recharts"; import "@internal/private"',
	);
	put(
		"index.html",
		basic +
			"<button>Export chat</button><!-- <button>Export CSV</button> -->",
	);
	const next = portfolio(root);
	assert.ok(
		next.summary.includes("download the sample conversation"),
		next.summary,
	);
	assert.ok(next.techStack.includes("Recharts"));
	assert.doesNotMatch(
		JSON.stringify(next),
		/internal|private|export data as CSV/i,
	);
	assert.deepEqual(next, portfolio(root));
	assert.ok(next.summary.length <= 280 && next.techStack.length <= 10);
	put("index.html", basic);
	put("preview.js", "");
	assert.deepEqual(portfolio(root), before);
});

test("discover unfamiliar capabilities and public dependencies and drop them when removed", (t) => {
	const root = mkdtempSync(join(tmpdir(), "discovery-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	function put(name, text) {
		const file = join(root, name);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, text);
	}
	const button = '<button id="transcribe">Transcribe podcasts</button>';
	const disabled = button.replace("<button", "<button disabled");
	const link = '<a href="/acoustic-fingerprints">Acoustic fingerprints</a>';
	const hidden = "<section hidden>" + button + "</section>";
	const other =
		'<button onClick={go} aria-label="Personal email" />' +
		"<button onClick={go}>Decode secret keys</button>" +
		"<button onClick={go}>Rotate A9c112</button>" +
		"<button onClick={go}>Delete records</button>" +
		'<button id="inactive">Rotate drawings</button><p>Translate captions</p>';
	const base =
		'<script src="./preview.js"></script>' +
		hidden +
		disabled +
		other +
		"<!--" +
		button +
		'--><script src="https://mirror.invalid/fixture.js"></script>';
	put("index.html", base);
	put(
		"preview.js",
		'document.getElementById("transcribe").addEventListener("click", run);',
	);
	put("vendor/wavesurfer.js.min.js", "");
	const before = portfolio(root);
	assert.doesNotMatch(
		JSON.stringify(before),
		/transcribe|fingerprints|secret|personal email|records|captions|rotate|wavesurfer|fixture|private|unlisted|unused|mirror|phantom/i,
	);
	put(
		"index.html",
		base +
			button +
			link +
			'<script src="./vendor/wavesurfer.js.min.js"></script>',
	);
	const after = portfolio(root);
	assert.match(after.summary, /Transcribe podcasts/);
	assert.match(after.summary, /Acoustic fingerprints/);
	assert(
		after.techStack.includes("wavesurfer.js"),
		after.techStack.join(", "),
	);
	assert.doesNotMatch(
		JSON.stringify(after),
		/secret|personal email|records|captions|rotate|fixture|private|unlisted|unused|mirror|phantom/i,
	);
	assert.deepEqual(after, portfolio(root));
	assert(after.summary.length <= 280 && after.techStack.length <= 10);
	put("index.html", base);
	assert.deepEqual(portfolio(root), before);
});
