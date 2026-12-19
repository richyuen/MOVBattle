// The picture's finishing touches, each drawn only and each with its own switch: none of them is part of the battle.
//   reflections  the room mirrored in the lacquer (map/redesign/wood/set.ts studioCube)
//   miniature    a tilt-shift blur toward the top and bottom of a pulled-back view (render/miniature.ts)
//   bases        a soft team-coloured disc under each man in a pulled-back view (render/teamBases.ts)
//   motes        dust drifting in the lamp light (render/ambient.ts)
//   shimmer      the resin water's surface moving (render/ambient.ts)
//   finale       the last fall in slow motion and confetti over the winners (main.ts)
// ?polish=0 turns all of them off (a capture that must match an older shot passes it); ?polish=-miniature,-motes turns those off.
// Headless and in the battle worker there is no picture, and all are off.

export type Polish = "reflections" | "miniature" | "bases" | "motes" | "shimmer" | "finale";

const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
const spec = params.get("polish") ?? "";
const none = spec === "0" || spec === "off" || params.get("headless") === "1" || params.get("mirror") === "worker";
const dropped = new Set(spec.split(",").filter((s) => s.startsWith("-")).map((s) => s.slice(1)));

export function polishOn(name: Polish): boolean {
  return !none && !dropped.has(name);
}
