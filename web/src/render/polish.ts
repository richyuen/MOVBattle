// The picture's finishing touches, each drawn only and each with its own switch: none of them is part of the battle.
//   reflections  the room mirrored in the lacquer (map/redesign/wood/set.ts studioCube)
//   miniature    a tilt-shift blur toward the top and bottom of a pulled-back view (render/miniature.ts)
//   bases        a soft team-coloured disc under each man in a pulled-back view (render/teamBases.ts)
//   motes        dust drifting in the lamp light (render/ambient.ts)
//   shimmer      the resin water's surface moving (render/ambient.ts)
//   finale       the last fall in slow motion and confetti over the winners (main.ts)
//   wheels       wheels that turn with the ground covered (render/unitLife.ts)
//   sway         cloth, plumes and tails that lag behind a move (render/unitLife.ts)
//   cheer        the winners' arms up and a hop once the result is in (render/unitLife.ts)
//   nock         an arrow on the string while a bow is drawn (render/unitLife.ts)
//   gear         what a man held falls from his hand when he dies (render/unitLife.ts)
//   carry        long weapons carried upright out of a fight and lifted over a friend ahead (render/unitLife.ts)
//   heads        a great beast turns its head aside at another big body (render/unitLife.ts)
//   faces        painted eyes that blink, start wide at a blow and shut in death (render/unitLife.ts)
//   marks        the felt pressed by feet, rutted by wheels and scuffed where men fell, through the battle (render/battleMarks.ts)
//   blocks       a siege blast beside the scenery knocks painted toy blocks off it (render/blockDebris.ts)
//   highlights   after a worker battle, its key moments fought again with the camera cut to each (render/highlights.ts)
//   wear         chips of bare wood knocked out of a unit as it loses health (render/unitLife.ts)
// ?polish=0 turns all of them off (a capture that must match an older shot passes it); ?polish=-miniature,-motes turns those off.
// Headless and in the battle worker there is no picture, and all are off.

export type Polish = "reflections" | "miniature" | "bases" | "motes" | "shimmer" | "finale" | "wheels" | "sway" | "cheer" | "nock" | "gear" | "wear" | "faces" | "carry" | "heads" | "marks" | "blocks" | "highlights";

const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
const spec = params.get("polish") ?? "";
const none = spec === "0" || spec === "off" || params.get("headless") === "1" || params.get("mirror") === "worker";
const dropped = new Set(spec.split(",").filter((s) => s.startsWith("-")).map((s) => s.slice(1)));

export function polishOn(name: Polish): boolean {
  return !none && !dropped.has(name);
}
