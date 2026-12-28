import { createStore } from "zustand/vanilla";
import snapshot from "../data/releases.json";
import { normalizeRelease } from "./normalize-release";
import { isOlderTag } from "./release-candidate";
import { type Release, snapshotSchema } from "./releases";

export const releaseEndpoint =
	"https://api.github.com/repos/tangency-labs/solidcraft/releases/latest";
export const releaseCacheKey = "solidcraft:release:v1";
export const releaseCacheTTL = 5 * 60 * 1000;
type Listener = (release: Release, unavailable: boolean) => void;
export const releaseStore = createStore<{
	release: Release;
	unavailable: boolean;
	ready: boolean;
}>()(() => ({
	release: snapshotSchema.parse(snapshot),
	unavailable: false,
	ready: false,
}));
let started = false;
let lastAttempt = 0;
let pending: Promise<void> | undefined;

export function readCachedRelease(
	value: string | null,
	now = Date.now(),
): Release | null {
	try {
		const release = snapshotSchema.parse(JSON.parse(value || "null"));
		const age = now - Date.parse(release.observedAt);
		return release.verification === "github-api-validated" && age >= 0
			? release
			: null;
	} catch {
		return null;
	}
}

async function refresh() {
	if (pending || Date.now() - lastAttempt < releaseCacheTTL) return;
	lastAttempt = Date.now();
	pending = (async () => {
		try {
			const response = await fetch(releaseEndpoint, {
				headers: { Accept: "application/vnd.github+json" },
				credentials: "omit",
				signal: AbortSignal.timeout(10_000),
			});
			if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
			const release = normalizeRelease(
				await response.json(),
				new Date().toISOString(),
				true,
			);
			releaseStore.setState({ release, unavailable: false });
			try {
				localStorage.setItem(releaseCacheKey, JSON.stringify(release));
			} catch {
				/* Storage is optional. */
			}
		} catch {
			releaseStore.setState({ unavailable: true });
		} finally {
			releaseStore.setState({ ready: true });
		}
	})();
	await pending;
	pending = undefined;
}

// One request/timer per document, shared by Astro metadata and React islands.
export function startReleaseUpdates() {
	if (!started) {
		started = true;
		try {
			const cached = readCachedRelease(localStorage.getItem(releaseCacheKey));
			// A page built since the visitor's last visit knows a newer release than
			// the saved one, which must not come back while GitHub refuses to answer.
			const built = releaseStore.getState().release;
			if (cached && !isOlderTag(cached.tag, built.tag)) {
				releaseStore.setState({
					release: cached,
					ready: Date.now() - Date.parse(cached.observedAt) < releaseCacheTTL,
				});
				lastAttempt = Date.parse(cached.observedAt);
			}
		} catch {
			/* Private browsing and disabled storage still fetch normally. */
		}
		window.setInterval(() => {
			if (!document.hidden) void refresh();
		}, releaseCacheTTL);
		document.addEventListener("visibilitychange", () => {
			if (!document.hidden) void refresh();
		});
	}
	void refresh();
}

export function watchReleases(listener: Listener) {
	startReleaseUpdates();
	const { release, unavailable } = releaseStore.getState();
	listener(release, unavailable);
	return releaseStore.subscribe((state) =>
		listener(state.release, state.unavailable),
	);
}
