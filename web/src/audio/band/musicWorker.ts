// The music's worker: writes and mixes a phrase at a time, as the page asks for one (../music.ts). It has nothing to do with the battle's worker and knows
// nothing of the game but whether there is a battle and how hot it is.

import { seededRandom } from "../../physics/random";
import type { MusicAsk, MusicTake } from "../music";
import { CLOCKWORK, CLOCKWORK_ROOM, Clockwork } from "./clockwork";
import { Mixdown } from "./mixdown";
import { WORKBENCH, WORKBENCH_ROOM, Workbench } from "./workbench";

const answer = (self as unknown as { postMessage(m: MusicTake, give: Transferable[]): void }).postMessage.bind(self);
let bench: { band: Workbench; mix: Mixdown } | null = null, clock: { band: Clockwork; mix: Mixdown } | null = null;

self.onmessage = (e: MessageEvent<MusicAsk>): void => {
  const { id, mood, rate, visit, fresh, heat } = e.data;
  let phrase, mix: Mixdown;
  if (mood === "calm") {
    bench ??= { band: new Workbench(seededRandom(visit * 7919 + 11), visit), mix: new Mixdown(rate, WORKBENCH, WORKBENCH_ROOM) };
    phrase = bench.band.next();
    mix = bench.mix;
  } else {
    clock ??= { band: new Clockwork(seededRandom(visit * 6007 + 5), visit), mix: new Mixdown(rate, CLOCKWORK, CLOCKWORK_ROOM) };
    if (fresh) clock.band.begin();
    phrase = clock.band.next(heat);
    mix = clock.mix;
  }
  const [left, right] = mix.render(phrase.notes, phrase.lead, phrase.rest ? Infinity : phrase.seconds);
  answer({ id, mood, left, right, lead: phrase.lead, seconds: phrase.seconds, rest: phrase.rest, says: phrase.says }, [left.buffer, right.buffer]);
};
