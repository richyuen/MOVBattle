// Battles kept: the ones the player saves, and by itself the last one fought in the sandbox, to be laid out again on another visit or sent to someone as a link
// (core/battleCode.ts). They lie in this browser alone. The page of the maps has a second sign, Battles, and under it a card for each: the map's photograph with
// both armies on it, which a click lays out, its name, and what else can be done with it. At the head of them the way to a challenge (ui/challengeBoard.ts), and the last
// one there was: whoever left one would have to find its link again.

import { battleCode, CHALLENGE_LINK, challengeCode, LINK, NAME_LENGTH, readBattle, readChallenge, tidyName, type Battle, type Challenge, type Known } from "../core/battleCode";
import { handOn, saysCopied } from "./handOn";
import { money } from "./unitBoard";

const KEY = "movbattle.battles", MOST = 60;

interface Entry { id: number; at: number; code: string }
/** The last challenge that was opened here, or (`own`) made here and sent */
interface Dare extends Entry { own: boolean }
interface All { kept: Entry[]; last: Entry | null; challenge?: Dare }
export interface KeptBattle extends Battle { id: number; at: number }

export class KeptBattles {
  constructor(readonly known: Known) {}

  /** Read afresh each time: another tab may have saved one meanwhile */
  private _read(): All {
    const entry = (e: unknown): e is Entry => { const o = e as Entry | null; return typeof o === "object" && o !== null && Number.isFinite(o.id) && Number.isFinite(o.at) && typeof o.code === "string"; };
    try {
      const all = JSON.parse(localStorage.getItem(KEY) ?? "null") as { kept?: unknown; last?: unknown; challenge?: unknown } | null, dare = all?.challenge;
      return { kept: Array.isArray(all?.kept) ? all.kept.filter(entry) : [], last: entry(all?.last) ? all.last : null, ...(entry(dare) ? { challenge: { ...dare, own: (dare as Dare).own === true } } : {}) };
    } catch { return { kept: [], last: null }; }
  }

  private _write(all: All): boolean {
    try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; }
  }

  private _open(e: Entry): KeptBattle | null {
    const got = readBattle(e.code, this.known);
    return got && got.battle.men.length > 0 ? { ...got.battle, id: e.id, at: e.at } : null;
  }

  /** What the player has saved, the newest first */
  get all(): KeptBattle[] { return this._read().kept.map((e) => this._open(e)).filter((b): b is KeptBattle => b !== null).sort((a, b) => b.at - a.at); }

  /** The last battle fought, on this visit or an earlier one */
  get last(): KeptBattle | null { const e = this._read().last; return e && this._open(e); }

  /** Its number, or why not */
  keep(battle: Battle): number | "full" | "no room" {
    const all = this._read(), now = Date.now(), id = Math.max(0, ...all.kept.map((e) => e.id)) + 1;
    if (all.kept.length >= MOST) return "full";
    all.kept.push({ id, at: now, code: battleCode(battle) });
    return this._write(all) ? id : "no room";
  }

  rename(id: number, name: string): void {
    const all = this._read(), e = all.kept.find((k) => k.id === id), battle = e && this._open(e);
    if (!e || !battle) return;
    e.code = battleCode({ ...battle, name });
    this._write(all);
  }

  drop(id: number): void {
    const all = this._read();
    this._write({ ...all, kept: all.kept.filter((e) => e.id !== id) });
  }

  noteLast(battle: Battle): void { this._write({ ...this._read(), last: { id: 0, at: Date.now(), code: battleCode(battle) } }); }

  /** The last challenge opened here, or made here and sent on */
  get challenge(): { it: Challenge; at: number; own: boolean } | null {
    const e = this._read().challenge, got = e && readChallenge(e.code, this.known);
    return e && got ? { it: got.challenge, at: e.at, own: e.own } : null;
  }

  noteChallenge(challenge: Challenge, own: boolean): void { this._write({ ...this._read(), challenge: { id: 0, at: Date.now(), code: challengeCode(challenge), own } }); }
}

/** An address that opens the game on this battle */
export function battleLink(battle: Battle): string {
  return `${location.origin}${location.pathname}${LINK}${battleCode(battle)}`;
}
export function challengeLink(challenge: Challenge): string {
  return `${location.origin}${location.pathname}${CHALLENGE_LINK}${challengeCode(challenge)}`;
}

/** What the cards ask of the game */
export interface BattleHost {
  /** The field as it stands, or null with no one on it */
  now(): Battle | null;
  lay(battle: Battle): void;
  photo(map: string): string;
  mapTitle(map: string): string;
  unitTitle(id: string): string;
  face(id: string, className: string): HTMLElement | null;
  /** A line at the head of the page */
  say(line: string): void;
  touch: boolean;
  /** The board where the army on the field is made into a challenge; or that of one already made, its army back on the field */
  makeChallenge(made?: Challenge): void;
  openChallenge(challenge: Challenge): void;
}

const SAID = {
  none: "Click one to lay it out. Set some units down yourself, and the battle can be saved here.",
  now: "Save this battle, and it is here on your next visit. Share makes a link that holds all of it.",
  some: "Click one to lay it out. They are kept in this browser; Share makes a link that holds the whole battle.",
};
const sameField = (a: Battle, b: Battle): boolean => battleCode({ ...a, name: "" }) === battleCode({ ...b, name: "" });

export const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
};
export const button = (text: string, act: (b: HTMLButtonElement) => void): HTMLButtonElement => {
  const b = make("button", "btn", text);
  b.type = "button";
  b.addEventListener("click", () => act(b));
  return b;
};

/** Fills the page's grid with a card for the field as it is, the last battle, each one saved, and under them the ones that are ready made */
export function showBattles(grid: HTMLElement, kept: KeptBattles, ready: Battle[], host: BattleHost, fresh = 0): void {
  const again = (id = 0): void => showBattles(grid, kept, ready, host, id);
  const now = host.now(), last = kept.last, all = kept.all, cards: HTMLElement[] = [], here = now ? all.find((b) => sameField(b, now)) : undefined;
  const save = (battle: Battle): void => {
    const id = kept.keep(battle);
    if (typeof id === "number") again(id);
    else host.say(id === "full" ? `There is room for ${MOST} battles: delete one first.` : "This browser has no room left to keep it. Share still makes a link.");
  };
  const isReady = (b: Battle): boolean => ready.some((r) => sameField(r, b));
  if (now && !here && !isReady(now)) {
    const keep = button("Save", () => save(now));
    keep.classList.add("first");
    cards.push(card(now, host, { heading: "On the field now", foot: [keep, button("Share", (b) => share(b, now, host))] }));
  }
  if (last && !(now && sameField(now, last)) && !all.some((b) => sameField(b, last)) && !isReady(last)) {
    cards.push(card(last, host, { heading: "The last battle", when: last.at, open: () => host.lay(last), foot: [button("Save", () => save(last)), button("Share", (b) => share(b, last, host))] }));
  }
  const own = cards.length, dare = kept.challenge;
  if (dare) {
    const { it, at } = dare, heading = [dare.own ? "Your challenge" : "The last challenge", it.name].filter(Boolean).join(": ");
    cards.push(card(it, host, { heading, against: it, when: at, open: () => (dare.own ? host.makeChallenge(it) : host.openChallenge(it)), foot: [button("Share", (b) => void shareLink(b, b.closest(".kept"), { title: it.name, url: challengeLink(it) }, host, "this army to beat"))] }));
  }
  for (const battle of all) {
    const sure = button("Delete", (b) => {
      if (b.classList.contains("sure")) { kept.drop(battle.id); again(); return; }
      b.classList.add("sure");
      b.textContent = "Sure?";
      setTimeout(() => { b.classList.remove("sure"); b.textContent = "Delete"; }, 2600);
    });
    const c = card(battle, host, { rename: (name) => { battle.name = name; kept.rename(battle.id, name); }, when: battle.at, open: () => host.lay(battle), foot: [button("Share", (b) => share(b, battle, host)), sure] });
    c.classList.toggle("active", battle === here);
    c.classList.toggle("fresh", battle.id === fresh);
    cards.push(c);
  }
  const said = all.length || own > 1 ? SAID.some : now ? SAID.now : SAID.none;
  host.say(host.touch ? said.replace("Click", "Tap") : said);
  cards.push(make("h2", "kept-head", "Ready to fight"));
  for (const battle of ready) {
    const c = card(battle, host, { heading: battle.name, open: () => host.lay(battle), foot: [button("Share", (b) => share(b, battle, host))] });
    c.classList.toggle("active", Boolean(now && sameField(battle, now)));
    cards.push(c);
  }
  grid.replaceChildren(challengeStrip(now, host), ...cards);
  // (just saved: its name is there to be typed over, but a finger would have the keyboard come up over it)
  if (fresh && !host.touch) grid.querySelector<HTMLInputElement>(".kept.fresh input")?.select();
}

/** The way to a challenge, across the head of the page; with no one on the field, what it wants first */
function challengeStrip(now: Battle | null, host: BattleHost): HTMLElement {
  const strip = make("div", "kept-challenge"), say = make("p", ""), go = button("Make a challenge", () => host.makeChallenge());
  say.append(make("b", "", "Challenge a friend"), ` ${now ? "Send your army as a link, with as many coins as you like to beat it." : "Set an army down on the field first. Then it can be sent as a link, with as many coins as you like to beat it."}`);
  strip.append(say);
  if (now) { go.classList.add("first"); strip.append(go); }
  return strip;
}

/** `against`: it is a challenge, whose other side is so many coins and no one yet */
interface CardParts { heading?: string; rename?: (name: string) => void; when?: number; against?: Challenge; open?: () => void; foot: HTMLElement[] }

/** One side's plate: how many it has, and whom it has most of */
export function sidePlate(men: readonly { id: string }[], team: number, host: BattleHost): HTMLElement {
  const kinds = new Map<string, number>(), side = make("span", `kept-side ${team === 0 ? "red" : "blue"}`);
  for (const m of men) kinds.set(m.id, (kinds.get(m.id) ?? 0) + 1);
  const most = [...kinds].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  side.append(make("b", "", String(men.length)), ...most.slice(0, 3).map(([id]) => host.face(id, "kept-face")).filter((f): f is HTMLElement => f !== null));
  side.title = most.map(([id, n]) => `${n} ${host.unitTitle(id)}`).join(", ") || "No one yet";
  return side;
}

/** The plate of the side whoever takes a challenge up has: what he may spend */
export function coinPlate(coins: number, team: number): HTMLElement {
  const side = make("span", `kept-side coins ${team === 0 ? "red" : "blue"}`);
  side.append(make("b", "", money(coins)));
  side.title = `${money(coins)} coins to beat it with`;
  return side;
}

function card(battle: Battle, host: BattleHost, parts: CardParts): HTMLElement {
  const c = make("div", "kept"), view = parts.open ? make("button", "kept-view") : make("div", "kept-view"), photo = make("img", "map-picker-thumb"), sides = make("span", "kept-sides");
  photo.alt = "";
  photo.src = host.photo(battle.map);
  for (const team of [0, 1]) sides.append(parts.against && team !== parts.against.army ? coinPlate(parts.against.coins, team) : sidePlate(battle.men.filter((m) => m.team === team), team, host));
  view.append(photo, sides);
  if (parts.open) {
    view.title = parts.against ? "Open it" : "Lay it out";
    view.setAttribute("aria-label", `${parts.against ? "Open" : "Lay out"} ${battle.name || "the challenge"}`);
    // (all of the card is the button, but for what else can be done with it)
    c.classList.add("opens");
    c.addEventListener("click", (e) => { const on = (e.target as Element).closest("button, input"); if (!on || on === view) parts.open!(); });
  }
  c.append(view);
  if (parts.rename) {
    const name = make("input", "kept-name");
    name.value = battle.name;
    name.maxLength = NAME_LENGTH;
    name.setAttribute("aria-label", "Name");
    name.title = "Click to name it";
    name.addEventListener("change", () => { const tidy = tidyName(name.value) || battle.name; name.value = tidy; parts.rename!(tidy); });
    name.addEventListener("keydown", (e) => { if (e.key === "Enter") name.blur(); });
    c.append(name);
  } else c.append(make("div", "kept-name", parts.heading));
  const foot = make("div", "kept-foot"), where = host.mapTitle(battle.map);
  foot.append(make("span", "kept-when", parts.when ? `${where}, ${new Date(parts.when).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : where), ...parts.foot);
  c.append(foot);
  return c;
}

/** Hands the battle's link on: to whatever a phone sends things with, else onto the clipboard, else to be copied by hand from under the card */
async function share(by: HTMLButtonElement, battle: Battle, host: BattleHost): Promise<void> {
  await shareLink(by, by.closest(".kept"), { title: battle.name, url: battleLink(battle) }, host, "this battle on their table");
}

/** The same for any link: `by` says for a moment that it is copied, and where it cannot be it stands in a line at the foot of `under`. `has`: what whoever opens it finds. Whether it has gone on its way */
export async function shareLink(by: HTMLButtonElement, under: Element | null, what: { title: string; url: string }, host: BattleHost, has: string, where = "under the battle"): Promise<boolean> {
  const how = await handOn(what, host.touch);
  if (how === "sent" || how === "called off") return how === "sent";
  if (how === "copied") {
    saysCopied(by);
    host.say(`The link is copied. Whoever opens it has ${has}.`);
    return true;
  }
  const by_hand = make("input", "kept-link");
  by_hand.readOnly = true;
  by_hand.value = what.url;
  under?.querySelector(".kept-link")?.remove();
  under?.append(by_hand);
  by_hand.select();
  host.say(`Copy the link ${where}. Whoever opens it has ${has}.`);
  return true;
}
