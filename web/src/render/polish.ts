// The picture's finishing touches, each drawn only and each with its own switch: none of them is part of the battle.
//   reflections  the room mirrored in the lacquer (render/studio.ts)
//   miniature    a lens over a table-top model: the fight sharp, the room behind and the near edge of the table soft (render/finish.ts)
//   shade        dark in the crevices and under the crowd, with a bounce of coloured light (render/finish.ts)
//   grain        what things are made of, close to: felt's fibres, wool, the rings and pores of wood (render/surfaces.ts)
//   grass        blades standing on every felt lawn, pressed where men tramp (render/grass.ts)
//   gloss        the scene mirrored in water, ice and polished floors (render/finish.ts)
//   bases        a soft team-coloured disc under each man in a pulled-back view (render/teamBases.ts)
//   yards        where each side may set its men down, while the field is laid out (render/yards.ts; without it the old build's guides)
//   motes        dust drifting in the lamp light (render/ambient.ts)
//   shimmer      the resin water's surface moving (render/ambient.ts)
//   title        the game's name in wooden letters on the lawn as the page opens (render/title.ts)
//   finale       the last fall in slow motion and confetti over the winners (main.ts)
//   wheels       wheels that turn with the ground covered (render/unitLife.ts)
//   sway         cloth, plumes and tails that lag behind a move (render/unitLife.ts)
//   cheer        the winners' arms up and a hop once the result is in (render/unitLife.ts)
//   nock         an arrow on the string while a bow is drawn (render/unitLife.ts)
//   gear         what a man held falls from his hand when he dies, and a mounted knight's lance is in his fist (render/unitLife.ts)
//   carry        long weapons carried upright out of a fight and lifted over a friend ahead (render/unitLife.ts)
//   heads        a great beast turns its head aside at another big body (render/unitLife.ts)
//   falls        a beast, a cart or a gun goes over on its side when it is dead, and a tank breaks down (render/keelOver.ts)
//   faces        painted eyes that blink, start wide at a blow and shut in death (render/unitLife.ts)
//   marks        the felt pressed by feet, rutted by wheels and scuffed where men fell, through the battle (render/battleMarks.ts)
//   blocks       a siege blast beside the scenery knocks painted toy blocks off it (render/blockDebris.ts)
//   highlights   after a worker battle, its key moments fought again with the camera cut to each (render/highlights.ts)
//   wear         chips of bare wood knocked out of a unit as it loses health (render/unitLife.ts)
//   spells       domes and shells of blown glass, beams with no hard edge, light lying on the ground, ice with cloud in it (render/spells.ts)
//   scout        the battle's, the replay's and the result's cameras stand where the fight can be seen (ui/battleView.ts)
// ?polish=0 turns all of them off (a capture that must match an older shot passes it); ?polish=-miniature,-motes turns those off.
// Headless and in the battle worker there is no picture, and all are off.

export type Polish = "reflections" | "miniature" | "shade" | "grain" | "grass" | "gloss" | "bases" | "yards" | "motes" | "shimmer" | "title" | "finale" | "wheels" | "sway" | "cheer" | "nock" | "gear" | "wear" | "faces" | "carry" | "heads" | "falls" | "marks" | "blocks" | "highlights" | "spells" | "scout";

const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
const spec = params.get("polish") ?? "";
const none = spec === "0" || spec === "off" || params.get("headless") === "1" || params.get("mirror") === "worker";
const dropped = new Set(spec.split(",").filter((s) => s.startsWith("-")).map((s) => s.slice(1)));

export function polishOn(name: Polish): boolean {
  return !none && !dropped.has(name);
}
