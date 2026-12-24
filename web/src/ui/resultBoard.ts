/**
 * How the battle went, hung under the sign that says who won it: what each side had left of what it sent, how long it took, and the best fighter on the
 * field, whoever he fought for (main.ts `tallyBattle`; combat/tally.ts). Styles: #resultTally in index.html and skin.css, with the unit board's figures.
 */
import { money } from "./unitBoard";

export interface Tally {
  sides: [{ sent: number; left: number }, { sent: number; left: number }];
  best: null | { displayName: string; team: number; harm: number; felled: number };
  seconds: number;
}

const make = (tag: string, className: string, text = ""): HTMLElement => { const e = document.createElement(tag); e.className = className; e.textContent = text; return e; };

/** A figure under its name, with a word after it */
function cell(className: string, name: string, figure: string, after = ""): HTMLElement {
  const c = make("div", `ub-fact ${className}`), number = make("b", "ub-figure", figure);
  if (after) number.append(" ", make("i", "ub-unit", after));
  c.append(make("i", "ub-label", name), number);
  return c;
}

/** `face` is the best fighter's portrait, `note` a line of its own under the figures ("" for none) */
export function showTally(el: HTMLElement, tally: Tally, face: HTMLElement | null, note: string): void {
  const { sides: [red, blue], best, seconds } = tally, s = Math.round(seconds), figures = make("div", "figures");
  figures.append(
    cell("side red", "Red", String(red.left), `of ${red.sent} left`),
    cell("side blue", "Blue", String(blue.left), `of ${blue.sent} left`),
    s < 60 ? cell("", "Time", String(s), s === 1 ? "second" : "seconds") : cell("", "Time", `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, "min"),
  );
  if (best) {
    const box = make("div", `best ${best.team === 0 ? "red" : "blue"}`);
    if (face) box.append(face);
    // (it is the damage that he is picked by: with the felled alone, one who had worn down a whole line was the best for "felled 1")
    box.append(cell("", "Best fighter", best.displayName, `${money(best.harm)} damage${best.felled > 0 ? `, felled ${best.felled}` : ""}`));
    figures.append(box);
  }
  el.replaceChildren(figures);
  if (note) el.append(make("p", "note", note));
}
