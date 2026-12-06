import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
	downloadBadge,
	formatMetric,
	totalDownloads,
} from "../src/lib/download-badge.ts";

test("download totals count every asset of every release once", () => {
	assert.equal(
		totalDownloads([
			{
				assets: [
					{ id: 1, download_count: 10 },
					{ id: 2, download_count: 5 },
				],
			},
			{ assets: [] },
			{
				assets: [
					{ id: 3, download_count: 100 },
					{ id: 1, download_count: 10 },
				],
			},
		]),
		115,
	);
});

test("badge numbers use the same short form as shields.io", () => {
	for (const [n, text] of [
		[0, "0"],
		[999, "999"],
		[1000, "1k"],
		[1234, "1.2k"],
		[9960, "10k"],
		[53676, "54k"],
		[999_499, "999k"],
		[999_500, "1M"],
		[3_343_141, "3.3M"],
		[12_600_000, "13M"],
	] as const)
		assert.equal(formatMetric(n), text, `${n}`);
});

test("the published badge is a valid shields endpoint", () => {
	const published = JSON.parse(
		readFileSync("public/badges/downloads.json", "utf8"),
	);
	assert.deepEqual(Object.keys(published), Object.keys(downloadBadge(0)));
	assert.equal(published.schemaVersion, 1);
	assert.equal(published.label, "downloads");
	assert.match(published.message, /^\d+(?:\.\d)?[kMGT]?$/);
});
