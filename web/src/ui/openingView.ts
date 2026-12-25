// How a battlefield is first seen: halfway between above and level, and as near as keeps in sight what the player has come for, which is everyone who stands there
// already and the front of the ground that is still to be built on. Every field was once opened from 88 m and nearly from above: the whole island was in the picture,
// and a man on it was a dot. It is seen from the south, red's side on the left; in an upright window, too narrow for both sides, from behind red's, blue's beyond it
// (from behind blue's where the player is blue: a challenge, against an army that stands as red).
// Arithmetic alone; main.ts says what is worth seeing (`worthSeeing`) and what of the window is open (`openPart`).

import type { CameraViewState } from "./cameraController";

export interface Spot { x: number; y: number; z: number }
/** The window, px, and how much of it the interface covers at each edge */
export interface Frame { width: number; height: number; top: number; foot: number; left: number; right: number }

/**
 * The view looks down by .beta from the vertical, and stands .near to .most off, so that the field is seen .half metres either way of its middle, and up to .far where
 * what is worth seeing is spread wider
 */
export const OPENING = { alpha: -Math.PI / 2, beta: 0.74, half: 44, near: 46, most: 62, far: 88 };

/** A window too narrow to have the two sides beside each other */
export const isUpright = (frame: { width: number; height: number }): boolean => frame.width < 0.8 * frame.height;

export function openingView(spots: readonly Spot[], frame: Frame, fov: number, blue = false): CameraViewState {
  const { alpha, beta, half, near, most, far } = OPENING, sin = Math.sin(beta), cos = Math.cos(beta), upright = isUpright(frame), way = blue ? -1 : 1;
  const tall = Math.tan(fov / 2), wide = tall * (frame.width / frame.height);
  let top = 1 - (2 * frame.top) / frame.height, foot = -1 + (2 * frame.foot) / frame.height;
  if (top - foot < 0.3) { top = 0.8; foot = 0; }
  const left = -1 + (2 * frame.left) / frame.width, right = 1 - (2 * frame.right) / frame.width;
  // each spot by how far it lies across the picture and how far on into it
  const seen = (spots.length ? spots : [{ x: 0, y: 0, z: 0 }]).map((s) => (upright ? { across: -s.z * way, on: s.x * way, y: s.y } : { across: s.x, on: s.z, y: s.y }));
  const lift = (cos * seen.reduce((sum, s) => sum + s.y, 0)) / seen.length;
  for (let r = lift + Math.min(most, Math.max(near, half / wide)); ; r += 1) {
    // `on`, how far on the lens looks: until what is seen lies in the middle of what is open
    let back = -60, ahead = 60, high = 0, low = 0;
    const deep = (s: { on: number; y: number }, on: number): number => Math.max(1, r + (s.on - on) * sin - s.y * cos);
    for (let i = 0; i < 24; i++) {
      const on = (back + ahead) / 2;
      high = -Infinity; low = Infinity;
      for (const s of seen) { const up = ((s.on - on) * cos + s.y * sin) / (deep(s, on) * tall); high = Math.max(high, up); low = Math.min(low, up); }
      if (high + low > top + foot) back = on; else ahead = on;
    }
    const on = (back + ahead) / 2;
    // `across`, how far to a side: only as far as it must
    let from = -Infinity, to = Infinity;
    for (const s of seen) { const d = wide * deep(s, on); from = Math.max(from, s.across - right * d); to = Math.min(to, s.across - left * d); }
    if (r < far && (high > top || low < foot || from > to)) continue;
    const across = from > to ? (from + to) / 2 : Math.min(to, Math.max(from, 0));
    return { alpha: upright ? alpha - (way * Math.PI) / 2 : alpha, beta, radius: r, target: upright ? { x: on * way, y: 0, z: -across * way } : { x: across, y: 0, z: on } };
  }
}
