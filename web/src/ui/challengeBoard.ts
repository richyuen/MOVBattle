// A challenge to a friend: the army on the field, sent as a link for someone else to beat with so many coins (core/battleCode.ts). Whoever opens it finds the army standing
// there locked, as a level's does (main.ts `beginChallenge`), and when it is fought may send the result back in words, or an army of his own. Nothing goes anywhere but in the
// link and the words that are sent. This is the board where one is made, in place of the cards on the page of battles, and the words.

import { NAME_LENGTH, tidyName, usefulCoins, type Battle, type Challenge, type Known } from "../core/battleCode";
import { sends } from "./handOn";
import { button, challengeLink, coinPlate, make, shareLink, sidePlate, type BattleHost } from "./keptBattles";
import { money } from "./unitBoard";

export interface MakerHost extends BattleHost {
  known: Known;
  cost(unit: string): number;
  /** Has it stand on the field here, as whoever opens the link will find it */
  tryOut(challenge: Challenge): void;
  /** Its link is on its way */
  sent(challenge: Challenge): void;
  /** To the cards again */
  back(): void;
}

const SAYS = "Whoever opens the link finds this army waiting, and has so many coins to beat it with.";

/** The board for the army that stands on the field; `was`: the challenge it was made into before */
export function showMaker(el: HTMLElement, field: Battle, host: MakerHost, was?: Challenge): void {
  const has = (team: number): boolean => field.men.some((m) => m.team === team);
  // (with both sides on the field, blue's: whoever plays against it is red then, as in a level)
  let army = was && has(was.army) ? was.army : has(1) ? 1 : 0;
  // what he has written himself; the rest goes by the army
  let named = "", asked: number | null = null;
  const men = (): Battle["men"] => field.men.filter((m) => m.team === army), worth = (): number => men().reduce((sum, m) => sum + host.cost(m.id), 0);
  const coins = (): number => usefulCoins(asked ?? worth(), host.known);
  const suggested = (): string => {
    const by = new Map<string, number>();
    for (const m of men()) by.set(m.id, (by.get(m.id) ?? 0) + host.cost(m.id));
    const most = host.unitTitle([...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "");
    return tidyName(men().length > 1 ? `${most} army` : most);
  };
  if (was && was.name !== suggested()) named = was.name;
  if (was && was.coins !== worth()) asked = was.coins;
  const challenge = (): Challenge => ({ map: field.map, name: named || suggested(), men: men(), army, coins: coins() });

  const view = make("div", "kept-view"), photo = make("img", "map-picker-thumb"), plates = make("span", "kept-sides");
  photo.alt = "";
  photo.src = host.photo(field.map);
  view.append(photo, plates);

  const sides = [0, 1].map((team) => {
    const b = button(team === 0 ? "Red" : "Blue", () => { army = team; asked = null; sync(); });
    b.classList.add(team === 0 ? "red" : "blue");
    return b;
  });
  const which = row("Army to beat", ...sides);
  which.classList.add("ch-armies");
  which.hidden = !(has(0) && has(1));

  const name = make("input", "ch-name");
  name.type = "text";
  name.maxLength = NAME_LENGTH;
  name.autocomplete = "off";
  name.addEventListener("input", () => { named = tidyName(name.value); });
  name.addEventListener("change", () => sync());

  const figure = make("input", "ch-figure"), said = make("p", "ch-said");
  figure.type = "text";
  figure.inputMode = "numeric";
  figure.autocomplete = "off";
  figure.maxLength = 13;
  figure.addEventListener("input", () => { asked = Number(figure.value.replace(/\D/g, "")) || null; compare(); });
  figure.addEventListener("focus", () => figure.select());
  figure.addEventListener("change", () => { if (asked !== null) asked = coins(); sync(); });
  for (const box of [name, figure]) box.addEventListener("keydown", (e) => { if (e.key === "Enter") box.blur(); });
  // a step is one of the second figure: 100 for an army of 1,680
  const step = (by: 1 | -1): void => {
    const size = Math.max(10, 10 ** (Math.floor(Math.log10(Math.max(1, worth()))) - 1)), now = coins();
    asked = usefulCoins((by > 0 ? Math.floor(now / size) + 1 : Math.ceil(now / size) - 1) * size, host.known);
    sync();
  };
  const less = button("\u2212", () => step(-1)), more = button("+", () => step(1));
  less.setAttribute("aria-label", "Fewer coins");
  more.setAttribute("aria-label", "More coins");

  const send = button(sends(host.touch) ? "Send the link" : "Copy the link", (b) => {
    const it = challenge();
    void shareLink(b, form, { title: it.name, url: challengeLink(it) }, host, "this army to beat", "at the foot of the board").then((gone) => { if (gone) host.sent(it); });
  });
  send.classList.add("first");
  const ways = make("div", "ch-ways");
  ways.append(send, button("Try it yourself", () => host.tryOut(challenge())), button("Back", () => host.back()));

  const form = make("div", "ch-form"), purse = make("span", "ch-purse");
  purse.append(less, figure, more);
  form.append(make("h2", "ch-head", "Challenge a friend"), which, row("Name", name), row("Coins to beat it", purse), said, ways);

  /** How the coins stand to what the army cost */
  const compare = (): void => {
    const cost = worth(), over = coins() - cost;
    said.textContent = over === 0 ? `That is what the army cost.` : `The army cost ${money(cost)}: your friend has ${money(Math.abs(over))} ${over > 0 ? "more" : "less"}.`;
    plates.replaceChildren(...[0, 1].map((team) => (team === army ? sidePlate(men(), team, host) : coinPlate(coins(), team))));
  };
  const sync = (): void => {
    sides.forEach((b, team) => b.setAttribute("aria-pressed", String(team === army)));
    name.value = named || suggested();
    figure.value = money(coins());
    compare();
  };
  sync();
  host.say(SAYS);
  el.replaceChildren(view, form);
}

let rows = 0;
function row(label: string, ...what: HTMLElement[]): HTMLElement {
  const line = make("div", "ch-row"), says = make("span", "ch-label", label), box = what[0].matches("input") ? what[0] : what[0].querySelector("input");
  says.id = `chRow${rows++}`;
  if (box) box.setAttribute("aria-labelledby", says.id);
  else { line.setAttribute("role", "group"); line.setAttribute("aria-labelledby", says.id); }
  line.append(says, ...what);
  return line;
}

// ─── What came of it ───
export interface Side { sent: number; left: number }
/** How a challenge went for whoever took it up: `won` null for a draw, `men` those he sent */
export interface Outcome { won: boolean | null; mine: Side; theirs: Side; seconds: number; spent: number; men: readonly { id: string }[] }

/** The result as a line or two to send back: "I beat "Mammoth army" in MOVBattle: 12 of my 16 units were left standing after 34 seconds." and what it took. Plain letters, for any telephone */
export function resultWords(it: Challenge, came: Outcome, unitTitle: (id: string) => string): string {
  const { won, mine, theirs, spent, men } = came, s = Math.round(came.seconds), after = `after ${s} second${s === 1 ? "" : "s"}`, name = it.name ? `"${it.name}"` : "";
  const left = (whose: string, side: Side): string =>
    side.sent === 1 ? `${whose} only unit was left standing` : side.left === side.sent ? `all ${side.sent} of ${whose} units were left standing` : `${side.left} of ${whose} ${side.sent} units ${side.left === 1 ? "was" : "were"} left standing`;
  const kinds = new Map<string, number>();
  for (const m of men) kinds.set(m.id, (kinds.get(m.id) ?? 0) + 1);
  const most = [...kinds].sort((a, b) => b[1] - a[1]), rest = most.length - MOST_KINDS, told = most.slice(0, MOST_KINDS).map(([id, n]) => `${n} x ${unitTitle(id)}`).join(", ");
  const army = `${money(spent)} of ${money(it.coins)} coins on ${told}${rest > 0 ? ` and ${rest} other kind${rest === 1 ? "" : "s"}` : ""}`;
  if (won === null) return `A draw against ${name || "your challenge"} in MOVBattle ${after}, with ${mine.left === 0 ? "no one" : mine.left} left on either side. I spent ${army}.`;
  return won ? `I beat ${name || "your challenge"} in MOVBattle: ${left("my", mine)} ${after}. I spent ${army}.` : `${name || "Your challenge"} beat me in MOVBattle: ${left("its", theirs)} ${after}. I spent ${army}.`;
}
const MOST_KINDS = 8;
