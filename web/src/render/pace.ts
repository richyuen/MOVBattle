// How much of the picture this graphics card is asked for. The whole of it costs about three times what the old look did, most of that in smooth
// edges, so a card that cannot keep up is asked for less, a step at a time (main.ts setPictureLevel does what each says):
//   1  edges smoothed afterwards (FXAA), not by four samples a pixel: half the cost
//   2  no finish (render/finish.ts: occlusion, mirrors, the lens) and no standing grass: a fifth, less than the old look asked
//   3  fewer pixels as well
// Settings > Picture: Full and Light are taken as said; Automatic starts where the card's name puts it and watches the frames. Only frames held up
// by the card count: one the page's own work fills (a big battle on a slow processor) would come no sooner for a plainer picture. A step that turns
// out to win nothing (a browser that draws thirty frames a second to save its battery) is taken back, and the watching ends there.
// ?picture=full|light|auto goes before the setting. A page a script drives is Full unless its address says otherwise, so shots are all of one picture.
// It is the picture alone: nothing of the battle reads any of this.

export type PictureChoice = "auto" | "full" | "light";

const KEY = "movbattle.picture";
export const LIGHT = 2, LEAST = 3;

/** .slow: ms a frame past which the picture is too much (42 a second); .wait: the most of a frame the page's own work may fill for the card to be
 *  to blame; .frames and .ms: how long a look at the frames lasts at least; .settle: frames let go by after a step; .won: what a step must save */
export const PACE = { slow: 24, awful: 90, wait: 0.6, frames: 8, ms: 500, settle: 5, won: 0.07 };

const asChoice = (s: string | null): PictureChoice | null => (s === "full" || s === "light" || s === "auto" ? s : null);

/** What was asked for: by the address, else (for a person) by the setting */
export function pictureChoice(): PictureChoice {
  const said = typeof location === "undefined" ? null : asChoice(new URLSearchParams(location.search).get("picture"));
  if (said) return said;
  if (typeof navigator !== "undefined" && navigator.webdriver) return "full";
  try { return asChoice(localStorage.getItem(KEY)) ?? "auto"; } catch { return "auto"; }
}

/** Where Automatic begins, by the card's name: those known to be weak are not made to fail first */
export function startLevel(card: string): number {
  if (/swiftshader|llvmpipe|softpipe|basic render/i.test(card)) return LEAST;
  if (/intel/i.test(card) && !/\barc\b/i.test(card)) return LIGHT;
  return /mali|adreno|powervr|videocore|xclipse/i.test(card) ? 1 : 0;
}

const middle = (list: number[]): number => list.slice().sort((a, b) => a - b)[list.length >> 1];

export class Pace {
  choice: PictureChoice;
  private _level = 0;
  private _gaps: number[] = [];
  private _works: number[] = [];
  private _skip = 0;
  private _slowBefore = false;
  /** The step last taken and what a frame took before it, until it is known whether it helped */
  private _tried: { from: number; gap: number } | null = null;
  private _done = false;

  constructor(card: string, private readonly _apply: (level: number) => void) {
    this.choice = pictureChoice();
    this._set(this.choice === "auto" ? startLevel(card) : this.choice === "light" ? LIGHT : 0);
  }

  get level(): number { return this._level; }

  /** The player's word, kept in this browser. Automatic goes on from the picture that is up. */
  choose(choice: PictureChoice): void {
    this.choice = choice;
    try { localStorage.setItem(KEY, choice); } catch { /* private mode: the choice lasts the visit */ }
    this._done = false;
    this._tried = null;
    this.rest();
    if (choice !== "auto") this._set(choice === "light" ? LIGHT : 0);
  }

  /** What is on the screen is not the field at its ordinary pace (a page over it, the title still covered, the tab just back): look afresh */
  rest(): void {
    this._gaps.length = this._works.length = 0;
    this._slowBefore = false;
    this._skip = PACE.settle;
  }

  /** Once a drawn frame: ms since the last, and how many of them the page's own work took */
  frame(gap: number, work: number): void {
    if (this.choice !== "auto" || this._done) return;
    if (this._skip > 0) { this._skip--; return; }
    this._gaps.push(gap);
    this._works.push(work);
    if (this._gaps.length < PACE.frames || this._gaps.reduce((a, b) => a + b, 0) < PACE.ms) return;
    const took = middle(this._gaps), held = middle(this._works) < took * PACE.wait;
    this._gaps.length = this._works.length = 0;
    if (this._tried) {
      const { from, gap: before } = this._tried;
      this._tried = null;
      if (took > before * (1 - PACE.won)) { this._done = true; this._set(from); return; }
    }
    const slow = took > PACE.slow && held;
    // twice running, so a map being built or a shader being made is not taken for the card's pace
    if (!slow || !this._slowBefore) { this._slowBefore = slow; return; }
    if (this._level >= LEAST) { this._done = true; return; }
    this._tried = { from: this._level, gap: took };
    this._set(Math.min(LEAST, this._level + (took > PACE.awful ? 2 : 1)));
    this.rest();
  }

  private _set(level: number): void {
    if (level === this._level) return;
    this._level = level;
    this._apply(level);
  }
}
