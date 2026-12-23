// The order solid things are drawn in. A set is boards laid on boards, and the card works out every pixel of a board only to paint over it whatever covers it,
// unless the cover is there already: seen from above, as many as seven boards lie one under another. So what lies on top goes first: the sheets of the ground,
// then all that stands about on them, then the sea, and last the table, the panel and the room, each worked out only where it shows. Within a mesh its highest
// triangles come first, for the same reason. Nothing of the picture hangs on it, as long as no two faces lie in one plane. Seen from above, a frame takes about
// a sixth less (December 2026, over all thirty maps), and two fifths less on the Ancient sandbox, whose cliffs are whole boards one on another.
import { RenderingGroup, type AbstractMesh, type Scene } from "@babylonjs/core";

/** A mesh's turn; one that is given none is drawn at 0 */
export const TURN = { ground: -1, sea: 1, behind: 2 };
interface Turned { drawTurn?: number }

export function drawnAt(mesh: AbstractMesh, turn: number): void { (mesh as AbstractMesh & Turned).drawTurn = turn; }

/** Has the scene draw by those turns, and within one by the paint, as the engine always does */
export function drawInTurn(scene: Scene): void {
  scene.setRenderingOrder(0, (a, b) => ((a.getMesh() as Turned).drawTurn ?? 0) - ((b.getMesh() as Turned).drawTurn ?? 0) || RenderingGroup.PainterSortCompare(a, b));
}

/** A mesh's triangles over again, the highest first, by their highest corners; those about as high as each other (a hand's breadth on a map with a tower) stay as they were */
export function highestFirst(p: ArrayLike<number>, i: ArrayLike<number>): Uint32Array {
  const n = i.length / 3, STEPS = 512, top = new Float32Array(n), out = new Uint32Array(i.length), at = new Uint32Array(STEPS + 1);
  let low = Infinity, high = -Infinity;
  for (let t = 0; t < n; t++) {
    top[t] = Math.max(p[i[t * 3] * 3 + 1], p[i[t * 3 + 1] * 3 + 1], p[i[t * 3 + 2] * 3 + 1]);
    // (as it was kept, to fewer places than it was worked out: measured any finer, the highest of all came out above itself, and was lost)
    const y = top[t];
    if (y < low) low = y;
    if (y > high) high = y;
  }
  const per = high > low ? (STEPS - 1) / (high - low) : 0, step = (t: number): number => Math.floor((high - top[t]) * per);
  for (let t = 0; t < n; t++) at[step(t) + 1]++;
  for (let k = 0; k < STEPS; k++) at[k + 1] += at[k];
  for (let t = 0; t < n; t++) { const to = at[step(t)]++ * 3; out[to] = i[t * 3]; out[to + 1] = i[t * 3 + 1]; out[to + 2] = i[t * 3 + 2]; }
  return out;
}
