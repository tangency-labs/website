import { readFile, writeFile } from "node:fs/promises";
import {
	downloadBadge,
	type ReleaseAssets,
	totalDownloads,
} from "../src/lib/download-badge.ts";

// `pnpm downloads:refresh` sums the download count of every SolidCraft release
// asset and rewrites public/badges/downloads.json when the shown number
// changes. The release workflow runs it on a schedule.
const output = "public/badges/downloads.json";
const releases: ReleaseAssets[] = [];
for (let page = 1; ; page++) {
	const response = await fetch(
		`https://api.github.com/repos/tangency-labs/solidcraft/releases?per_page=100&page=${page}`,
		{
			headers: {
				Accept: "application/vnd.github+json",
				"User-Agent": "solidcraft-website",
				...(process.env.GITHUB_TOKEN
					? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
					: {}),
			},
		},
	);
	if (!response.ok)
		throw new Error(
			`GitHub returned ${response.status}; existing badge left intact.`,
		);
	const batch = (await response.json()) as ReleaseAssets[];
	if (!Array.isArray(batch))
		throw new Error("Unexpected release list; existing badge left intact.");
	releases.push(...batch);
	if (batch.length < 100) break;
}
if (releases.length === 0)
	throw new Error("No releases returned; existing badge left intact.");

const total = totalDownloads(releases);
const json = `${JSON.stringify(downloadBadge(total), null, "\t")}\n`;
const current = await readFile(output, "utf8").catch(() => "");
if (current === json) {
	console.log(
		`downloads.json already shows ${downloadBadge(total).message} (${total} downloads, ${releases.length} releases).`,
	);
} else {
	await writeFile(output, json);
	console.log(
		`Updated downloads.json to ${downloadBadge(total).message} (${total} downloads, ${releases.length} releases).`,
	);
}
