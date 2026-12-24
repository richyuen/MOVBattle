// A battle's tally: the harm each man has done and the men he has felled, for the result (main.ts `bestFighter`). Bookkeeping alone: the battle never reads it.
//
// Health goes down in one place (RuntimeUnit.applyDamage), called from some seventy, so who struck is not handed along but noted here: the man whose attack
// is being worked out, set by each part of the battle's step as it takes a man up (SimulationSystem), and by a missile as it lands (whoever was acting when
// it was launched). Where there is none (fire, poison, a pit he was knocked into) the last man who struck him has it.
import type { RuntimeUnit } from "../units/runtimeUnit";

export const acting: { unit: RuntimeUnit | null } = { unit: null };
