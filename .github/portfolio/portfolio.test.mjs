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
