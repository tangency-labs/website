import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { routes, site } from "../../src/data/site";
import { studyPaths } from "../../src/data/study-paths";
import { releaseListEndpoint } from "../../src/lib/release-candidate";
import { mockProgress } from "./progress-fixture";
import {
	endpoint,
	fallbackTag,
	fallbackTagRe,
	fallbackVersionRe,
	githubRelease,
	mockDownloadAssets,
	packageCount,
	snapshotKinds,
} from "./release-fixture";

test.beforeEach(async ({ page }) => {
	await mockDownloadAssets(page);
	await mockProgress(page);
	await page.route(releaseListEndpoint, (route) =>
		route.fulfill({ json: rcList("v9.0.0-rc.1") }),
	);
	await page.route(endpoint, (route) =>
		route.fulfill({ json: githubRelease() }),
	);
});

for (const route of [
	...routes,
	"/solidcore/progress/",
	"/solidcore/progress/units/",
	"/solidcore/progress/issues/",
	"/solidcore/progress/ssi/",
]) {
	test(`route ${route} loads without browser errors or serious accessibility violations`, async ({
		page,
	}) => {
		const errors: string[] = [];
		page.on("pageerror", (error) => errors.push(error.message));
		page.on("console", (message) => {
			if (message.type() === "error" && !message.text().includes("404"))
				errors.push(message.text());
		});
		const response = await page.goto(route);
		expect(response?.status(), route).toBe(200);
		expect(response?.headers()["x-robots-tag"], route).toBeUndefined();
		await expect(page.locator('meta[name="robots"]'), route).toHaveAttribute(
			"content",
			"index, follow",
		);
		await expect(page.locator("h1"), route).toHaveCount(1);
		if (route.startsWith("/solidcore/progress/"))
			await expect(page.locator(".progress-provenance")).toBeVisible();
		const scan = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
			.analyze();
		expect(
			scan.violations.filter((v) =>
				["critical", "serious"].includes(v.impact || ""),
			),
			`Accessibility on ${route}`,
		).toEqual([]);
		expect(errors).toEqual([]);
	});
}

test("interior pages reflow on mobile, and font failure preserves usable content", async ({
	page,
}) => {
	for (const width of [320, 390, 768]) {
		await page.setViewportSize({ width, height: 844 });
		for (const route of routes.filter((route) => route !== "/")) {
			await page.goto(route);
			expect(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= window.innerWidth,
				),
				`Overflow on ${route} at ${width}`,
			).toBe(true);
		}
	}
	await page.route(/\.woff2$/, (route) => route.abort());
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	await expect(page.locator(".hero h1")).toBeVisible();
	// Download, Other downloads, and Try in your browser. Early access is only
	// on /download/.
	await expect(page.locator(".hero .actions a")).toHaveCount(3);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true);
});

test("hero actions stay visible and layouts reflow at representative widths", async ({
	page,
}) => {
	for (const width of [320, 390, 430, 768, 1024, 1280, 1536]) {
		await page.setViewportSize({ width, height: 932 });
		await page.goto("/");
		const actions = page.locator(".hero .actions");
		await expect(
			actions.getByRole("link", { name: /Download (for .+|SolidCraft)/ }),
		).toHaveAttribute("href", /^\/download\/$|\/releases\/download\//);
		await expect(
			actions.getByRole("link", { name: "Try in your browser" }),
		).toHaveAttribute("href", site.app);
		await expect(actions.locator(".pre-release-download")).toHaveCount(0);
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= window.innerWidth,
			),
			`Horizontal overflow at ${width}`,
		).toBe(true);
		if (width === 390 || width === 430) {
			const box = await actions.boundingBox();
			if (!box) throw new Error("Hero actions are missing.");
			expect(box.y + box.height).toBeLessThan(844);
		}
	}
	await page.screenshot({ path: "artifacts/home-desktop.png", fullPage: true });
	await page.setViewportSize({ width: 390, height: 844 });
	await page.screenshot({ path: "artifacts/home-mobile.png", fullPage: true });
});

test("mobile disclosure supports keyboard, Escape, and navigation", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	const menu = page.locator(".mobile-menu");
	const trigger = menu.locator("summary");
	await trigger.focus();
	await page.keyboard.press("Enter");
	await expect(menu).toHaveAttribute("open", "");
	await expect(
		menu.getByRole("link", { name: "Try in your browser" }),
	).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(menu).not.toHaveAttribute("open", "");
	await expect(trigger).toBeFocused();
	await trigger.click();
	await menu.getByRole("link", { name: "Features", exact: true }).click();
	await expect(page).toHaveURL("/features/");
});

test("download filters select correct architecture, show empty state, and reset", async ({
	page,
}) => {
	await page.goto("/download/");
	await expect(page.getByLabel("Platform", { exact: true })).toBeEnabled();
	await expect(page.locator(".package")).toHaveCount(packageCount);
	const initialDownload = await page
		.locator("[data-platform-download] a")
		.getAttribute("href");
	await page.getByLabel("Platform", { exact: true }).selectOption("Linux");
	await page.getByLabel("Architecture", { exact: true }).selectOption("ARM64");
	await page.getByLabel("Package format", { exact: true }).selectOption("DEB");
	await expect(page.locator(".package")).toHaveCount(1);
	await expect(page.locator(".package .button")).toHaveAttribute(
		"href",
		new RegExp(
			`releases/download/${fallbackTagRe}/solidcraft-${fallbackVersionRe}-linux-aarch64\\.deb$`,
		),
	);
	await expect(page.locator("[data-platform-download] a")).toHaveText(
		"Download SolidCraft for Linux",
	);
	await expect(page.locator("[data-platform-download] a")).toHaveAttribute(
		"href",
		new RegExp(`releases/download/${fallbackTagRe}/`),
	);
	await page.getByLabel("Platform", { exact: true }).selectOption("macOS");
	await expect(
		page.getByText("No matching package.", { exact: true }),
	).toBeVisible();
	await page.getByRole("button", { name: "Reset filters" }).click();
	await expect(page.locator(".package")).toHaveCount(packageCount);
	await expect(page.locator("[data-platform-download] a")).toHaveAttribute(
		"href",
		initialDownload ?? "",
	);
	await expect(page.locator(".page-intro .actions")).not.toContainText(
		"Try in your browser",
	);
	await page.screenshot({
		path: "artifacts/download-desktop.png",
		fullPage: true,
	});
});

test("macOS gets the disk image link while all artifacts stay visible", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "platform", { value: "MacIntel" });
		Object.defineProperty(navigator, "maxTouchPoints", { value: 0 });
		Object.defineProperty(navigator, "userAgent", {
			value: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
		});
	});
	await page.goto("/download/");
	await expect(page.locator("[data-platform-download] a")).toHaveText(
		"Download SolidCraft for macOS",
	);
	await expect(page.locator("[data-platform-download] a")).toHaveAttribute(
		"href",
		new RegExp(
			`releases/download/${fallbackTagRe}/solidcraft-${fallbackVersionRe}-macos-universal\\.dmg$`,
		),
	);
	await expect(page.locator(".package")).toHaveCount(packageCount);
});

test("no JavaScript preserves navigation, all packages, and selectable setup commands", async ({
	browser,
}) => {
	const context = await browser.newContext({
		javaScriptEnabled: false,
		viewport: { width: 390, height: 844 },
	});
	const page = await context.newPage();
	await page.goto("/download/");
	await expect(page.locator(".package")).toHaveCount(packageCount);
	await page
		.locator(".site-footer")
		.getByRole("link", { name: "AI assistants", exact: true })
		.click();
	await expect(
		page.locator("pre").filter({ hasText: "claude mcp add solidcraft" }),
	).toBeVisible();
	await expect(page.getByRole("button", { name: "Copy command" })).toHaveCount(
		0,
	);
	await context.close();
});

test("MCP copy succeeds, announces status, and retains focus", async ({
	page,
	context,
}) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto("/mcp/");
	const button = page.getByRole("button", { name: "Copy command" }).last();
	await button.click();
	await expect(page.locator(".copy-status").last()).toHaveText("Copied.");
	await expect(button).toBeFocused();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
		"claude mcp add solidcraft -- solidcraft-cli mcp",
	);
});

test("MCP copy failure keeps a selectable manual fallback", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "clipboard", {
			value: { writeText: () => Promise.reject(new Error("denied")) },
		});
	});
	await page.goto("/mcp/");
	await page.getByRole("button", { name: "Copy command" }).last().click();
	await expect(page.locator(".copy-status").last()).toContainText(
		"Select the command",
	);
	await expect(page.locator("pre").last()).toContainText("claude mcp add");
});

test("videos autoplay muted inline with looping and no native controls or third-party requests", async ({
	page,
}) => {
	const external: string[] = [];
	page.on("request", (request) => {
		if (
			!request.url().startsWith("http://127.0.0.1:4322") &&
			request.url() !== endpoint &&
			request.url() !== releaseListEndpoint
		)
			external.push(request.url());
	});
	await page.goto("/");
	for (const video of await page.locator("video").all()) {
		await video.scrollIntoViewIfNeeded();
		await expect
			.poll(() =>
				video.evaluate((element: HTMLVideoElement) => ({
					autoplay: element.autoplay,
					muted: element.muted,
					loop: element.loop,
					inline: element.playsInline,
					controls: element.controls,
				})),
			)
			.toEqual({
				autoplay: true,
				muted: true,
				loop: true,
				inline: true,
				controls: false,
			});
		await expect
			.poll(() =>
				video.evaluate((element: HTMLVideoElement) => element.currentTime),
			)
			.toBeGreaterThan(0);
		await expect
			.poll(() => video.evaluate((element: HTMLVideoElement) => element.paused))
			.toBe(false);
	}
	const hero = page.locator(".exhibit video");
	await expect(hero.locator("source")).toHaveAttribute(
		"src",
		"/studio/fork.mp4",
	);
	await expect(
		page.locator('video[src*="enclosure"], source[src*="enclosure"]'),
	).toHaveCount(0);
	await page.getByRole("button", { name: "Next demo" }).click();
	await expect(hero.locator("source")).toHaveAttribute(
		"src",
		"/studio/suspension.mp4",
	);
	await expect(page.locator("[data-title]")).toHaveAttribute(
		"href",
		"/showcase/double-wishbone-suspension/",
	);
	await page.getByRole("button", { name: "Previous demo" }).click();
	await expect(hero.locator("source")).toHaveAttribute(
		"src",
		"/studio/fork.mp4",
	);
	expect(external).toEqual([]);
});

test("progress report keeps unit details, source links, and working filters", async ({
	page,
}) => {
	const response = await page.goto("/solidcore/progress/");
	expect(response?.status()).toBe(200);
	await expect(page.locator(".progress-back")).toHaveAttribute(
		"href",
		"/solidcore/",
	);
	await page.goto("/solidcore/progress/units/");
	const search = page.getByLabel("Search");
	await search.fill("vector3d");
	await expect(page.locator("table tbody tr:visible")).not.toHaveCount(0);
	const unit = page.locator("table tbody tr:visible a").first();
	await unit.click();
	await expect(page.locator("h1")).toContainText("vector3d");
	await page.goto("/solidcore/progress/ssi/");
	await expect(page.locator("h1")).toHaveText("SSI corpus");
});

test("missing route returns an actual 404 and security headers are enforced", async ({
	page,
}) => {
	const response = await page.goto("/this-page-does-not-exist/");
	expect(response?.status()).toBe(404);
	expect(response?.headers()["x-robots-tag"]).toBeUndefined();
	expect(response?.headers()["content-security-policy"]).toContain(
		"object-src 'none'",
	);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText(
		"Page not found",
	);
	await page.getByRole("link", { name: "Back to SolidCraft" }).click();
	await expect(page).toHaveURL("/");
});

const systems = [
	{
		name: "Windows ARM64",
		platform: "Win32",
		agent: "Mozilla/5.0 (Windows NT 10.0; ARM64)",
		href: new RegExp(
			`releases/download/${fallbackTagRe}/solidcraft-${fallbackVersionRe}-windows-arm64\\.msi$`,
		),
	},
	{
		name: "Windows x86",
		platform: "Win32",
		agent: "Mozilla/5.0 (Windows NT 10.0; Win32; x86)",
		href: new RegExp(
			`releases/download/${fallbackTagRe}/solidcraft-${fallbackVersionRe}-windows-x86\\.msi$`,
		),
	},
	{
		name: "Windows x64",
		platform: "Win32",
		agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
		href: new RegExp(
			`releases/download/${fallbackTagRe}/solidcraft-${fallbackVersionRe}-windows-x64\\.msi$`,
		),
	},
	{
		name: "macOS",
		platform: "MacIntel",
		agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
		href: new RegExp(
			`releases/download/${fallbackTagRe}/solidcraft-${fallbackVersionRe}-macos-universal\\.dmg$`,
		),
	},
	{
		name: "Linux x86_64",
		platform: "Linux x86_64",
		agent: "Mozilla/5.0 (X11; Linux x86_64)",
		href: new RegExp(
			`releases/download/${fallbackTagRe}/solidcraft-${fallbackVersionRe}-linux-x86_64\\.AppImage$`,
		),
	},
];

async function spoof(
	page: import("@playwright/test").Page,
	platform: string,
	agent: string,
	touch = 0,
) {
	await page.addInitScript(
		({ platform, agent, touch }) => {
			Object.defineProperty(navigator, "platform", { value: platform });
			Object.defineProperty(navigator, "userAgent", { value: agent });
			Object.defineProperty(navigator, "maxTouchPoints", { value: touch });
			// Client hints would report this runner's real CPU.
			Object.defineProperty(navigator, "userAgentData", { value: undefined });
		},
		{ platform, agent, touch },
	);
}

const rcList = (tag: string) => [
	{
		tag_name: tag,
		draft: false,
		prerelease: true,
		html_url: `https://github.com/tangency-labs/solidcraft/releases/tag/${tag}`,
		assets: [
			"windows-x64.msi",
			"linux-x86_64.AppImage",
			"macos-universal.dmg",
		].map((suffix, index) => {
			const name = `solidcraft-${tag.slice(1)}-${suffix}`;
			return {
				id: index + 1,
				name,
				size: 10,
				browser_download_url: `https://github.com/tangency-labs/solidcraft/releases/download/${tag}/${name}`,
			};
		}),
	},
];

for (const system of systems) {
	test(`home button is a plain link to the installer and clicking it stays on the page: ${system.name}`, async ({
		page,
	}) => {
		await spoof(page, system.platform, system.agent);
		const downloads: string[] = [];
		const assetRequests: string[] = [];
		const navigations: string[] = [];
		page.on("download", (download) => downloads.push(download.url()));
		page.on("request", (request) => {
			if (request.url().includes("/releases/download/"))
				assetRequests.push(request.url());
		});
		page.on("framenavigated", (frame) => {
			if (frame === page.mainFrame()) navigations.push(frame.url());
		});
		await page.goto("/");
		const button = page.locator(".hero .actions a.button.primary");
		await expect(button).toHaveAttribute("href", system.href);
		await expect(
			page.locator(".hero .actions").getByRole("link", {
				name: "Other downloads",
			}),
		).toHaveAttribute("href", "/download/");
		// Loading the page never touches an asset or starts a download.
		expect(assetRequests).toEqual([]);
		expect(downloads).toEqual([]);
		// A click serves the asset (mocked here, as an attachment) and the
		// visitor stays on the same page.
		const before = page.url();
		await button.click();
		await page.waitForTimeout(500);
		expect(page.url()).toBe(before);
		expect(navigations.every((url) => url === before)).toBe(true);
		expect(assetRequests).toHaveLength(1);
	});
}

test("phones lead with the browser app and link desktop downloads to /download/", async ({
	page,
}) => {
	await spoof(
		page,
		"Linux armv8l",
		"Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile",
		5,
	);
	await page.goto("/");
	await expect(page.locator(".hero .actions a.button.primary")).toHaveAttribute(
		"href",
		site.app,
	);
	await expect(
		page
			.locator(".hero .actions")
			.getByRole("link", { name: "Download for desktop" }),
	).toHaveAttribute("href", "/download/");
});

for (const path of ["/", "/download/"]) {
	test(`${path} never downloads or navigates to an asset by itself`, async ({
		page,
	}) => {
		const downloads: string[] = [];
		const assetRequests: string[] = [];
		const navigations: string[] = [];
		page.on("download", (download) => downloads.push(download.url()));
		page.on("request", (request) => {
			if (request.url().includes("/releases/download/"))
				assetRequests.push(request.url());
		});
		page.on("framenavigated", (frame) => navigations.push(frame.url()));
		await page.goto(path);
		await page.waitForTimeout(1500);
		expect(downloads).toEqual([]);
		expect(assetRequests).toEqual([]);
		expect(
			navigations.every((url) => !url.includes("/releases/download/")),
		).toBe(true);
		const html = await page.content();
		expect(html).not.toMatch(/http-equiv=["']refresh/i);
		expect(await page.locator("iframe").count()).toBe(0);
		expect(
			await page
				.locator(
					'link[rel~="prefetch"], link[rel~="preload"][href*="releases/download"]',
				)
				.count(),
		).toBe(0);
	});
}

test("download page lists every platform's packages as direct links", async ({
	page,
}) => {
	await page.goto("/download/");
	await expect(page.locator(".package")).toHaveCount(packageCount);
	for (const platform of ["Windows", "macOS", "Linux", "FreeBSD"])
		await expect(
			page.locator(".package-platform", { hasText: platform }).first(),
		).toBeVisible();
	// Every platform keeps its core packages, CLI included.
	for (const [platform, kinds] of [
		["Windows", ["Installer (recommended)", "Portable ZIP", "CLI ZIP"]],
		["macOS", ["Disk image", "CLI ZIP"]],
		["Linux", ["AppImage", "DEB", "RPM", "Flatpak", "TAR archive"]],
		["FreeBSD", ["TAR archive"]],
	] as const)
		for (const kind of kinds)
			await expect(
				page
					.locator(".package", {
						has: page.locator(".package-platform", { hasText: platform }),
					})
					.locator("h3", { hasText: kind })
					.first(),
			).toBeVisible();
	// The bare Windows app (no installer) is listed exactly when the release ships it.
	await expect(
		page.locator(".package h3", { hasText: "App only, no installer" }),
	).toHaveCount(snapshotKinds("Windows", "x64").has("EXE installer") ? 1 : 0);
	for (const link of await page.locator(".package a.button").all())
		await expect(link).toHaveAttribute(
			"href",
			new RegExp(
				`^https://github\\.com/tangency-labs/solidcraft/releases/download/${fallbackTagRe}/`,
			),
		);
	// Windows x64 order: installer, portable zip, then the bare app when the
	// release ships one, then the CLI.
	const winKinds = page.locator(".package", { hasText: "x64" }).locator("h3");
	const winOrder = [
		"Installer (recommended)",
		"Portable ZIP",
		...(snapshotKinds("Windows", "x64").has("EXE installer")
			? ["App only, no installer"]
			: []),
		"CLI ZIP",
	];
	for (const [index, kind] of winOrder.entries())
		await expect(winKinds.nth(index)).toHaveText(kind);
	await expect(page.locator("[data-release-tag]")).toHaveText(fallbackTag);
	await expect(
		page.locator("a[data-release-checksums]").first(),
	).toHaveAttribute(
		"href",
		new RegExp(`releases/download/${fallbackTagRe}/SHA256SUMS\\.txt$`),
	);
	await expect(page.locator("[data-homebrew]")).toContainText(
		"brew install --cask tangency-labs/tap/solidcraft",
	);
	await expect(page.locator("#code-signing")).toContainText("notarized");
});

test("open source, AI workflows and models are discoverable without JavaScript", async ({
	browser,
}) => {
	const page = await browser.newPage({ javaScriptEnabled: false });
	try {
		await page.goto("/");
		await expect(page).toHaveTitle(/open-source CAD/i);
		await expect(page.locator("h1")).toContainText("Open-source CAD");
		await expect(
			page.locator("#open-source a", { hasText: "Source on GitHub" }),
		).toHaveAttribute("href", site.repo);
		await expect(page.locator("#fork blockquote")).toHaveText(
			"“Make me a motorcycle fork crown.”",
		);
		await page
			.locator("#fork")
			.getByRole("link", { name: "Explore agentic CAD" })
			.click();
		await expect(page).toHaveURL("/agentic-cad/");
		await expect(page.locator("h1")).toContainText("Agentic CAD");
		await expect(page.locator('main a[href="/mcp/"]')).toHaveCount(1);
		await page.goto("/showcase/");
		for (const path of Object.values(studyPaths)) {
			await expect(page.locator(`main a[href="${path}"]`)).toBeVisible();
		}
	} finally {
		await page.close();
	}
});

test("the fork crown build can be scrubbed by keyboard with reduced motion", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	const control = page.getByRole("slider", { name: "Build timeline" });
	await expect(control).toBeVisible();
	await expect(page.locator("#fork a[download]")).toHaveAttribute(
		"href",
		"/studio/fork.sc",
	);
	await expect(page.locator("#fork a").first()).toHaveAttribute(
		"href",
		/^https:\/\/app\.solidcraft\.io\/\?open=.*workshop\.solidcraft\.io.*fork\.sc$/,
	);
	await expect(
		page.locator("#fork").getByRole("link", { name: "Workshop" }),
	).toHaveAttribute(
		"href",
		"https://workshop.solidcraft.io/model/bherbruck/split-clamp-fork-crown",
	);
	await expect(
		page.getByRole("button", { name: "Play animation" }),
	).toBeVisible();
	await control.press("End");
	await expect(page.locator("#stage")).toHaveText("Finished crown");
	await control.press("Home");
	await expect(page.locator("#stage")).toHaveText("Outline");
	const expand = page.getByRole("button", { name: "Enter full screen" });
	await expand.click();
	const close = page.getByRole("button", { name: "Exit full screen" });
	await expect(close).toBeVisible();
	await close.click();
	await expect(expand).toBeVisible();
});
test("Showcase has six playable models and retains the original rover", async ({
	page,
	request,
}) => {
	await page.goto("/showcase/");
	await expect(page.locator("article.study")).toHaveCount(6);
	await expect(page.locator('a[href*="/model/ahmad/"]')).toHaveCount(0);
	for (const [id, slug] of Object.entries({
		suspension: "double-wishbone-front-suspension",
		radial: "seven-cylinder-radial-engine",
		vector: "two-axis-rocket-engine-gimbal",
		aster: "aster-rocker-bogie-rover",
	})) {
		await expect(
			page.locator(`#${id}`).getByRole("link", { name: "Workshop" }),
		).toHaveAttribute(
			"href",
			`https://workshop.solidcraft.io/model/bherbruck/${slug}`,
		);
	}
	for (const id of ["suspension", "radial", "vector", "aster", "gimbal"]) {
		const card = page.locator(`#${id}`);
		const source = `/studio/${id}`;
		const link = card.locator("a[download]");
		await expect(link).toHaveAttribute("href", `${source}.sc`);
		const data = await request.get(`${source}.sc`);
		expect(data.ok()).toBe(true);
		expect((await data.body()).subarray(0, 2).toString()).toBe("PK");
		await expect(card.locator("source")).toHaveAttribute(
			"src",
			`${source}.mp4`,
		);
		await card.getByRole("button", { name: /Play/ }).click();
		await expect
			.poll(() =>
				card.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime),
			)
			.toBeGreaterThan(0);
		await card.locator("video").evaluate((v: HTMLVideoElement) => v.pause());
	}
	await page.locator('a[href="/showcase/selene/"]').click();
	await expect(page.locator("h1")).toHaveText("SELENE rover");
});
