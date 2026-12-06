// The README downloads badge. shields.io's own GitHub downloads badge reads
// "invalid" once a repository has this many releases, so the release sync
// sums the count itself and publishes a shields endpoint JSON at
// https://solidcraft.io/badges/downloads.json.

export type ReleaseAssets = {
	assets: { id: number; download_count: number }[];
};

export type DownloadBadge = {
	schemaVersion: 1;
	label: "downloads";
	message: string;
	color: "brightgreen";
};

// Every asset of every release (stable, pre-release and nightly), each once.
export function totalDownloads(releases: ReleaseAssets[]): number {
	const counts = new Map<number, number>();
	for (const release of releases)
		for (const asset of release.assets)
			counts.set(asset.id, asset.download_count);
	let total = 0;
	for (const count of counts.values()) total += count;
	return total;
}

const prefixes = ["k", "M", "G", "T"];

// The same short form as shields.io's metric formatter: 999, 1.2k, 54k, 3.3M.
export function formatMetric(n: number): string {
	for (let i = prefixes.length - 1; i >= 0; i--) {
		const limit = 1000 ** (i + 1);
		if (n < limit) continue;
		const scaled = n / limit;
		if (scaled < 10) {
			const oneDecimal = scaled.toFixed(1);
			if (!oneDecimal.endsWith("0")) return `${oneDecimal}${prefixes[i]}`;
		}
		const rounded = Math.round(scaled);
		if (rounded < 1000 || i === prefixes.length - 1)
			return `${rounded}${prefixes[i]}`;
		return `1${prefixes[i + 1]}`;
	}
	return `${n}`;
}

export function downloadBadge(total: number): DownloadBadge {
	return {
		schemaVersion: 1,
		label: "downloads",
		message: formatMetric(total),
		color: "brightgreen",
	};
}
