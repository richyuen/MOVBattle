// A battle laid out on a sandbox field as a short text: the map, a name, and who stands where. It is what the browser keeps (ui/keptBattles.ts) and what a link holds
// after its `#battle=`, so it may come from anyone: all of it is checked as it is read, and whoever this game does not know is left out and counted.
//   a byte for the version, the map and the name, then for each kind of unit of a side its id, the side, how many, and where each stands in 256ths of a metre;
//   as base64 with the two characters an address will not carry swapped. Two hundred men are about 1,400 characters.
// A challenge (after `#challenge=`) is one side's army for someone else to beat, and how many coins he has to do it with: the same text with a version of its own, the
// coins and the army's side after the name, and no side for each kind.

import type { Man } from "../ui/fieldEdits";

export interface Battle { map: string; name: string; men: Man[] }
/** Everyone in it is of side `army`; whoever opens it has the other side, and so many coins */
export interface Challenge extends Battle { army: number; coins: number }

/** What this game knows, the most men it lets a side have, and the fewest coins that buy anyone and the most that a side full of the dearest would cost */
export interface Known { map(id: string): boolean; unit(id: string): boolean; most: number; coins: { least: number; most: number } }

export const NAME_LENGTH = 40;
export const LINK = "#battle=", CHALLENGE_LINK = "#challenge=";
const VERSION = 1, CHALLENGE = 2, FINE = 256;

/** The same men in the same places give the same text, in whatever order they were set down */
export const battleCode = (battle: Battle): string => write(battle, null);
export const challengeCode = (challenge: Challenge): string => write(challenge, challenge);

/** The battle a text holds, and how many of its men had to be left out; null if it holds none, or one on a map there is not */
export function readBattle(code: string, known: Known): { battle: Battle; lost: number } | null {
  const got = read(code, known, VERSION);
  return got && { battle: got.battle, lost: got.lost };
}

/** The challenge a text holds, its coins as many as can be of use; null if it holds none, or one with no one to beat */
export function readChallenge(code: string, known: Known): { challenge: Challenge; lost: number } | null {
  const got = read(code, known, CHALLENGE);
  if (!got || got.battle.men.length === 0) return null;
  return { challenge: { ...got.battle, army: got.army, coins: usefulCoins(got.coins, known) }, lost: got.lost };
}

export const usefulCoins = (coins: number, known: Known): number => Math.max(known.coins.least, Math.min(known.coins.most, Math.round(coins)));

function write(battle: Battle, challenge: { army: number; coins: number } | null): string {
  const out: number[] = [challenge ? CHALLENGE : VERSION], utf8 = new TextEncoder();
  const text = (s: string): void => { const bytes = utf8.encode(s); out.push(bytes.length, ...bytes); };
  const pair = (n: number): void => { out.push((n >> 8) & 255, n & 255); };
  const fine = (v: number): number => Math.max(-32768, Math.min(32767, Math.round(v * FINE)));
  text(battle.map);
  text(tidyName(battle.name));
  if (challenge) {
    pair(Math.floor(challenge.coins / 65536));
    pair(challenge.coins % 65536);
    out.push(challenge.army);
  }
  const kinds = new Map<string, [number, number][]>();
  for (const m of battle.men) {
    const kind = `${m.team}${m.id}`;
    if (!kinds.has(kind)) kinds.set(kind, []);
    kinds.get(kind)!.push([fine(m.x), fine(m.z)]);
  }
  pair(kinds.size);
  for (const [kind, places] of [...kinds].sort(([a], [b]) => (a < b ? -1 : 1))) {
    text(kind.slice(1));
    if (!challenge) out.push(Number(kind[0]));
    pair(places.length);
    for (const [x, z] of places.sort((a, b) => a[0] - b[0] || a[1] - b[1])) { pair(x); pair(z); }
  }
  let raw = "";
  for (const byte of out) raw += String.fromCharCode(byte);
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function read(code: string, known: Known, version: number): { battle: Battle; army: number; coins: number; lost: number } | null {
  try {
    const raw = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    let at = 0;
    const byte = (): number => { if (at >= raw.length) throw new RangeError("cut short"); return raw.charCodeAt(at++); };
    const pair = (): number => (byte() << 8) | byte();
    const place = (): number => { const n = pair(); return (n > 32767 ? n - 65536 : n) / FINE; };
    const text = (): string => { const bytes = new Uint8Array(byte()); for (let i = 0; i < bytes.length; i++) bytes[i] = byte(); return new TextDecoder("utf-8", { fatal: true }).decode(bytes); };
    if (byte() !== version) return null;
    const map = text(), name = tidyName(text()), men: Man[] = [], count = [0, 0];
    if (!known.map(map)) return null;
    const challenge = version === CHALLENGE, coins = challenge ? pair() * 65536 + pair() : 0, army = challenge ? byte() : 0;
    if (army > 1) return null;
    let lost = 0;
    for (let kinds = pair(); kinds > 0; kinds--) {
      const id = text(), team = challenge ? army : byte(), ours = known.unit(id) && team < 2;
      for (let n = pair(); n > 0; n--) {
        const x = place(), z = place();
        if (!ours || count[team] >= known.most) { lost++; continue; }
        count[team]++;
        men.push({ id, team, x, z, yaw: NaN }); // (facing the enemy, as everyone is set down)
      }
    }
    return { battle: { map, name, men }, army, coins, lost };
  } catch { return null; }
}

/** One line of at most NAME_LENGTH characters, whatever was typed */
export function tidyName(name: string): string {
  return [...name.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim()].slice(0, NAME_LENGTH).join("").trim();
}
