export const models = [
	{
		id: "suspension",
		title: "Double-wishbone suspension",
		study: "Steering and travel",
		joints: 23,
		alt: "Double wishbones pivot as yellow springs compress and the steering rack turns both front hubs",
		text: "The rack moves 35 mm each way. As one wheel rises and the other drops, each hub travels 55 mm from full droop to full bump.",
	},
	{
		id: "radial",
		title: "Seven-cylinder radial",
		study: "Crank cycle",
		joints: 22,
		alt: "A cast crankcase surrounded by seven finned cylinders with paired pushrods",
		text: "Turn the crankshaft through one revolution. Section the case to follow the seven pistons and their connecting rods.",
	},
	{
		id: "vector",
		title: "Gimballed rocket engine",
		study: "Vector",
		joints: 2,
		alt: "A ribbed bell with curved feed lines, two pump housings and nested gimbal rings",
		text: "The inner ring and chamber pivot on perpendicular axes. Each swings through ±4.5° to sweep the nozzle in a circle.",
	},
	{
		id: "aster",
		title: "Aster rover",
		study: "Traverse",
		joints: 12,
		alt: "A six-wheel rover with articulated suspension and a stereo camera mast",
		text: "The rocker arms pivot 3° and the bogies pivot 8° in either direction. All six wheels turn as the stereo camera scans.",
	},

	{
		id: "gimbal",
		title: "Two-axis optical gimbal",
		study: "Cycle",
		joints: 2,
		alt: "A brass optical barrel tilts inside two nested gimbal rings",
		text: "The outer ring rolls 35°. The inner ring tilts the optics 24° to either side on a second pair of trunnions.",
	},
	{
		id: "v12",
		title: "V12 engine",
		study: "Cycle",
		joints: null,
		alt: "A V12 with twelve intake trumpets, red cam covers and a moving timing drive",
		text: "Watch the timing drive through two turns of the crank. The two banks of six cylinders sit at 60° to each other.",
	},
] as const;
export const coiloverUrl =
	"https://workshop.solidcraft.io/model/bherbruck/coilover";
export const demos = [
	{
		id: "fork",
		title: "Split-clamp fork crown",
		alt: "A finished aluminum fork crown in the SolidCraft editor with its feature timeline and sketches",
	},
	...models,
] as const;
