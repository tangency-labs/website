import { studyPaths } from "./study-paths.ts";

export const site = {
	name: "SolidCraft",
	url: "https://solidcraft.io",
	app: "https://app.solidcraft.io/",
	moveDesigns: "https://app.solidcraft.io/move-designs.html",
	rcDownloads: "/download/#release-candidate",
	appRc: "https://app-rc.solidcraft.io/",
	discord: "/discord",
	discordInvite: "https://discord.gg/FtU4NQNVDH",
	docs: "https://docs.solidcraft.io/",
	workshop: "https://workshop.solidcraft.io/",
	repo: "https://github.com/tangency-labs/solidcraft",
	kernel: "https://github.com/tangency-labs/solidcore",
	progress: "https://tangency-labs.github.io/solidcore/",
	releases: "https://github.com/tangency-labs/solidcraft/releases",
	latestRelease: "https://github.com/tangency-labs/solidcraft/releases/latest",
} as const;

export const guide = (chapter: string) => `${site.docs}guide/${chapter}.html`;
export const nav = [
	{ label: "Features", href: "/features/" },
	{ label: "Agentic CAD", href: "/agentic-cad/" },
	{ label: "Showcase", href: "/showcase/" },
	{ label: "Workshop", href: site.workshop },
	{ label: "Docs", href: site.docs },
];
// Shown as icons in the desktop header and by name in the mobile menu.
export const socialNav = [
	{ label: "GitHub", href: site.repo, icon: "github" },
	{ label: "Discord", href: site.discordInvite, icon: "discord" },
] as const;
export const routes = [
	"/",
	"/features/",
	"/agentic-cad/",
	"/mcp/",
	"/solidcore/",
	"/download/",
	"/showcase/",
	...Object.values(studyPaths),
	"/showcase/pi-enclosure/",
	"/showcase/selene/",
	"/docs/",
	"/developers/",
	"/disclaimer/",
	"/licenses/",
	"/privacy/",
];
