// The first steps: whoever has never fought a battle here is told under Start what to do next, one line at a time. What is said goes by what stands on the field and
// not by a script, so it may all be done in any order, or put away with Skip; whoever would sooner see a fight first has one set up for him; and the ground a line speaks of is washed in its side's colour for a moment
// (render/yards.ts). When the first battle has been fought it is over, and the browser remembers it. A page that a script drives has none unless its address asks
// for them (?guide=1).

import { money } from "./unitBoard";

const KEY = "movbattle.firstSteps";
/** How long the ground a line speaks of is washed, s, and how long after a battle begins it is said that a man can be taken by hand, s */
const POINT = 4.5, TAKE = 9;

export interface Stands { red: number; blue: number; /** in a level or a challenge (`dared`): which side is the player's, what he has to spend, null with no price on anyone, and whether what is left of it buys no one any more */ level: { side: number; dared: boolean; budget: number | null; broke: boolean } | null; touch: boolean; /** where red's half and blue's lie as the field is seen now */ halves: Half[] }
export type Half = "left" | "right" | "near" | "far";

export class FirstSteps {
  private _on: boolean;
  private _said = "";
  private _points: number | "both" | null = null;
  private readonly _line: HTMLElement;
  private readonly _offer: HTMLButtonElement;

  /** `known`: the player has been here before, and won something. `setUp` lays a battle out for him, if he asks for one */
  constructor(private readonly _el: HTMLElement, known: boolean, setUp: () => void) {
    const asked = new URLSearchParams(location.search).get("guide") === "1";
    let kept: string | null = null;
    try { kept = localStorage.getItem(KEY); } catch { /* private mode: they are said on every visit */ }
    this._on = asked || (!navigator.webdriver && !known && kept === null);
    this._line = document.createElement("span");
    const button = (text: string, act: () => void): HTMLButtonElement => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", act);
      return b;
    };
    this._offer = button("Set one up for me", setUp);
    _el.append(this._line, this._offer, button("Skip", () => this.over()));
  }

  get on(): boolean { return this._on; }

  /** Said, or put away for good */
  over(): void {
    if (!this._on) return;
    this._on = false;
    this._say("");
    try { localStorage.setItem(KEY, "done"); } catch { /* private mode */ }
  }

  /** From the settings: all of it over again */
  again(): void {
    this._on = true;
    this._said = "";
    try { localStorage.removeItem(KEY); } catch { /* private mode */ }
  }

  /** What to do next, by what stands on the field; null while it is not being laid out */
  sync(field: Stands | null): void {
    if (!this._on || !field) { this._say(""); return; }
    const { red, blue, level, touch, halves } = field, click = touch ? "tap" : "click", on = halves.map((h) => (h === "left" || h === "right" ? `on the ${h}` : `on the ${h} side`));
    if (level) {
      if ((level.side === 0 ? red : blue) > 0) this._say(level.broke ? "That is all your coins can buy. Press Start when you are ready." : "More of them make it easier. Press Start when you are ready.");
      else this._say(`Pick a unit below and ${click} the ${halves[level.side]} half to set it down.${level.budget ? ` You have ${level.dared ? `${money(level.budget)} coins to beat this army with` : `${level.budget} to spend`}.` : ""}`, level.side);
    } else if (red > 0 && blue > 0) this._say("Add as many as you like, then press Start.");
    else if (red > 0) this._say(`Now someone to fight them: ${click} blue's half, ${on[1]}.`, 1);
    else if (blue > 0) this._say(`Now someone to fight them: ${click} red's half, ${on[0]}.`, 0);
    else this._say(`Pick a unit below and ${click} the field: red ${on[0]}, blue ${on[1]}.`, "both", true);
  }

  private _say(line: string, points: number | "both" = -1, offer = false): void {
    if (line === this._said) return;
    this._said = line;
    this._offer.hidden = !offer;
    this._el.classList.toggle("offers", offer);
    this._points = line ? points : null;
    this._line.textContent = line;
    this._el.classList.toggle("visible", line !== "");
    // (played afresh for each line)
    this._el.classList.remove("new");
    if (line) { void this._el.offsetWidth; this._el.classList.add("new"); }
  }

  /** Once for each line: whose ground it speaks of (-1: no one's), and how long that is to be washed */
  points(): { team: number | undefined; seconds: number } | null {
    const at = this._points;
    this._points = null;
    return at === null ? null : { team: at === "both" ? undefined : at, seconds: POINT };
  }

  /** Whether it is time to say that a man can be taken by hand, so many seconds into the battle */
  saysTake(seconds: number, touch: boolean): boolean { return this._on && !touch && seconds < TAKE; }
}
