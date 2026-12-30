import { site } from "./site";
import type { demos } from "./studio";

const workshopBase = "https://workshop.solidcraft.io/model/bherbruck/";
export const workshop: Partial<Record<(typeof demos)[number]["id"], string>> = {
	fork: `${workshopBase}split-clamp-fork-crown`,
	suspension: `${workshopBase}double-wishbone-front-suspension`,
	radial: `${workshopBase}seven-cylinder-radial-engine`,
	vector: `${workshopBase}two-axis-rocket-engine-gimbal`,
	aster: `${workshopBase}aster-rocker-bogie-rover`,
};

export function openModel(id: "fork" | "gimbal") {
	const target = new URL(site.app);
	const source =
		id === "fork"
			? "https://workshop.solidcraft.io/api/files/288caf71-d1d4-4096-b800-3c245a2d0064/open/fork.sc"
			: new URL("/studio/gimbal.sc", site.url).href;
	target.searchParams.set("open", source);
	return target.href;
}
