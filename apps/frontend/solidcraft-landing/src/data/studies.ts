import type { studyPaths } from "./study-paths";

export const notes = {
	fork: {
		summary:
			"Watch an AI agent build a motorcycle fork crown in SolidCraft. Download the parametric CAD model and explore its sketches and cuts.",
		focus: "Follow a sketch through the timeline",
		build:
			"The outline starts as a closed sketch. An extrusion gives it thickness, then the clamp bosses and steering stem collar build up the part. Pocket cuts remove material between the bores.",
		tryIt:
			"Change ForkDiameter in Parameters. The equal constraint in the Forks sketch resizes both bores together. Step forward to see how the clamp slots meet them.",
		limit:
			"The clamp threads are simplified. This example is for CAD practice only. Do not install it on a vehicle.",
		next: "suspension",
	},
	suspension: {
		summary:
			"Explore an editable double-wishbone front suspension in SolidCraft. Watch the rack steer both hubs as the wishbones pivot and the springs compress.",
		focus: "Follow the rack to the wheels",
		build:
			"The rack moves the track rods, which turn the uprights. The upper and lower wishbones pivot around the cradle as one wheel rises and the other drops.",
		tryIt:
			"Play Steering and travel. Look down from above to compare the inner and outer steering angles. Switch to a front view and follow the piston into the damper as the spring shortens.",
		limit:
			"PortStroke and StarboardStroke drive spring compression. This study shows the motion without calculating spring forces.",
		next: "fork",
	},
	radial: {
		summary:
			"Download a seven-cylinder radial engine CAD assembly. Inspect the crankshaft, connecting rods and piston guides in an editable SolidCraft motion study.",
		focus: "Trace one piston through a revolution",
		build:
			"Each piston slides along its own cylinder axis. A link connects its wrist joint to an eccentric crank pin, turning shaft rotation into a sequence of piston strokes.",
		tryIt:
			"Section the case through the shaft and play Crank cycle. Follow Link 1 from the crank pin to Piston 1, then compare it with the next cylinder around the case.",
		limit:
			"The links share a simplified crank pin. The study omits valve timing and combustion.",
		next: "v12",
	},
	vector: {
		summary:
			"Open a gimballed rocket engine in SolidCraft and explore how two perpendicular pivots steer the nozzle in a circular motion study.",
		focus: "Separate pitch from yaw",
		build:
			"The thrust frame supports a pivoting ring. The chamber mounts inside the ring on a second axis at right angles to the first. Together the pivots let the nozzle point in two directions.",
		tryIt:
			"Run Vector and watch the ring first, then the nozzle lip. Look along the nozzle axis to see the circular path that the two joint motions produce together.",
		limit:
			"This exterior model demonstrates the linkage. It does not simulate thrust, fluid flow or heat transfer.",
		next: "gimbal",
	},
	aster: {
		summary:
			"Explore a six-wheel rocker-bogie rover CAD assembly with a moving stereo camera. Download Aster and play its suspension study in SolidCraft.",
		focus: "Watch a pair of wheels share a pivot",
		build:
			"Each side has a rocker connected to the chassis and a shorter bogie carrying two wheels. The stereo camera has separate pan and tilt joints above the equipment bay.",
		tryIt:
			"Play Traverse from the side. Follow the bogie pivot as the paired wheels move relative to the rocker. Then switch to the front to see the camera scan independently.",
		limit:
			"The study uses keyframes for the terrain response. It does not calculate contact forces.",
		next: "suspension",
	},
	gimbal: {
		summary:
			"Explore a two-axis optical gimbal with an editable SolidCraft CAD file. Follow the brass barrel as the nested rings rotate about separate axes.",
		focus: "Find the moving axis",
		build:
			"The cradle supports the outer ring on its roll axis. Inside that ring, a second pair of pivots carries the optical barrel. Rolling the outer ring also rotates the tilt axis.",
		tryIt:
			"Play Cycle. Look down the barrel and follow the inner pivots as the outer ring rolls. A side view makes it easier to isolate the barrel’s tilt.",
		limit:
			"This assembly demonstrates joint motion. It does not model optical performance or active stabilization.",
		next: "vector",
	},
	v12: {
		summary:
			"Watch a V12 engine assembly move in SolidCraft. Follow the crankshaft, timing drive and two cylinder banks in a mechanical CAD animation.",
		focus: "Follow the timing drive",
		build:
			"Two banks of six cylinders flank the crankshaft. The intake trumpets sit between the red covers, leaving the drive at the front visible as the view rotates.",
		tryIt:
			"Play the clip and follow one pulley through the cycle. Pause at a front view to compare the rotating drive with the stationary block and covers.",
		limit:
			"This example is available as a video only. It illustrates motion without simulating combustion or power output.",
		next: "radial",
	},
} as const satisfies Record<
	keyof typeof studyPaths,
	{
		summary: string;
		focus: string;
		build: string;
		tryIt: string;
		limit: string;
		next: keyof typeof studyPaths;
	}
>;
