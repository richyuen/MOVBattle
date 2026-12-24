/**
 * The board that says what a unit is: its name and its price, what it does in a line (data/unitLines.ts), and four figures. Over the tray it speaks of the
 * card under the mouse; in placement also of the man the mouse rests on, which in a level is how one learns whom one is up against. A finger has no hover:
 * there it hangs under the top bar for a while after a tap on a card or on a man. It is looked at and never touched (index.html, skin.css: #unitBoard).
 */
import type { UnitDefinition } from "../data/unitDefinitions";
import { UNIT_LINES, UNIT_REACH } from "../data/unitLines";
import { UNIT_DAMAGE } from "../data/unitDamage";

/** A price or a sum of money as it is read: 1,200 */
export const money = (n: number): string => Math.round(n).toLocaleString("en-US");

/** How long it stays when nothing holds it there, ms */
const LINGER = 4500;

type Fact = [name: string, figure: string, unit: string, note?: string];

/** Health, harm (a second, or a time for one who strikes once and is long about the next; and to how many), reach and pace */
function facts(def: UnitDefinition): Fact[] {
  const [perSecond, atOnce, first] = UNIT_DAMAGE[def.id] ?? [0, 0, 0], reach = UNIT_REACH[def.id] ?? def.engageRange;
  const harm = perSecond >= 1 ? [money(perSecond), "/s"] : first >= 5 ? [money(first), "a time"] : null;
  return [
    ["Health", money(def.maxHealth), ""],
    ["Damage", harm?.[0] ?? "\u2013", harm?.[1] ?? "", harm && atOnce >= 1.9 ? `to ${Math.round(atOnce)} at once` : ""],
    ["Reach", reach < 5 ? reach.toFixed(1) : String(Math.round(reach)), "m"],
    ["Pace", def.moveSpeed.toFixed(1), "m/s"],
  ];
}

export class UnitBoard {
  private _shown = "";
  private _timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly _el: HTMLElement) {}

  get shown(): boolean { return this._shown !== ""; }

  /** Over a card of the tray, as long as the mouse is on it */
  overCard(def: UnitDefinition, card: HTMLElement): void {
    this._write(def);
    const box = card.getBoundingClientRect(), tray = card.closest("#unitPanel")?.getBoundingClientRect() ?? box;
    this._put(box.left + box.width / 2, tray.top - 10, true);
  }

  /** By a man on the field, clear of the pointer */
  byPointer(def: UnitDefinition, x: number, y: number): void {
    this._write(def);
    const { offsetWidth: w, offsetHeight: h } = this._el;
    const right = x + 26 + w < innerWidth - 8;
    this._put(right ? x + 26 + w / 2 : x - 26 - w / 2, Math.min(innerHeight - 8, Math.max(h + 8, y + h * 0.35)), true);
  }

  /** For a while: under the top bar for a card or a man that was tapped, over its card for a step through the roster by key */
  awhile(def: UnitDefinition, card?: HTMLElement | null): void {
    if (card) this.overCard(def, card);
    else { this._write(def); this._put(0, 0, false); }
    this._timer = setTimeout(() => this.hide(), LINGER);
  }

  hide(): void {
    if (this._timer) clearTimeout(this._timer);
    this._timer = null;
    if (!this._shown) return;
    this._shown = "";
    this._el.classList.remove("visible", "floats");
  }

  private _write(def: UnitDefinition): void {
    if (this._timer) clearTimeout(this._timer);
    this._timer = null;
    if (this._shown !== def.id) {
      const make = (tag: string, className: string, text = ""): HTMLElement => { const e = document.createElement(tag); e.className = className; e.textContent = text; return e; };
      const head = make("div", "ub-head"), figures = make("div", "ub-facts");
      head.append(make("b", "ub-name", def.displayName), make("b", "unit-price", money(def.cost)));
      for (const [name, figure, unit, note] of facts(def)) {
        const cell = make("div", "ub-fact"), number = make("b", "ub-figure", figure);
        if (unit) number.append(make("i", "ub-unit", ` ${unit}`));
        cell.append(make("i", "ub-label", name), number);
        if (note) cell.append(make("i", "ub-note", note));
        figures.append(cell);
      }
      this._el.replaceChildren(head, make("p", "ub-line", UNIT_LINES[def.id] ?? ""), figures);
    }
    this._shown = def.id;
    this._el.classList.add("visible");
  }

  /** Its foot's middle at a point of the window, kept inside it; or in its own place under the top bar */
  private _put(x: number, foot: number, floats: boolean): void {
    const el = this._el;
    el.classList.toggle("floats", floats);
    if (!floats) { el.style.left = el.style.top = ""; return; }
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)))}px`;
    el.style.top = `${Math.round(Math.max(8, foot - h))}px`;
  }
}
