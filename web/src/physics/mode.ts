// ?physics=off|debug|hits|ragdoll|full (docs/physics-plan.md). The default is full since 2026-12-09 (the user's sign-off on phase 4e);
// ?physics=off is the old battle, unchanged. Phase 1 adds debug: the collision shapes drawn over the units, nothing else (a battle under debug is the battle under
// off). Phase 2 adds hits: missiles and blows land on body parts (physics/hits.ts). Each later mode builds on the one before it.
export type PhysicsMode = "off" | "debug" | "hits" | "ragdoll" | "full";

const MODES: readonly PhysicsMode[] = ["off", "debug", "hits", "ragdoll", "full"];

function readMode(): PhysicsMode {
  if (typeof location === "undefined") return "off";
  const asked = new URLSearchParams(location.search).get("physics");
  return MODES.includes(asked as PhysicsMode) ? (asked as PhysicsMode) : "full";
}

export const physicsMode: PhysicsMode = readMode();

/** Whether hits land on body parts: under hits and the modes that build on it */
export function partHitsOn(mode: PhysicsMode): boolean {
  return mode === "hits" || mode === "ragdoll" || mode === "full";
}

/** Whether men who fall are ragdolls (physics/ragdolls.ts): under ragdoll and full */
export function ragdollsOn(mode: PhysicsMode): boolean {
  return mode === "ragdoll" || mode === "full";
}

/** Whether the living stand in the ragdolls' world as kinematic bodies (phase 4a): under full */
export function livingInWorld(mode: PhysicsMode): boolean {
  return mode === "full";
}

/**
 * Crowd contact from part shapes (phase 4a slice 3, combat/simulationSystem.ts crowdParts): under full, two living men touch where their parts,
 * as wide as the figures are drawn, do (docs/physics-phase4.md)
 */
export function crowdPartsFor(mode: PhysicsMode): "off" | "shadow" | "on" {
  return mode === "full" ? "on" : "off";
}

/** The fallen are free (phase 4d, physics/ragdolls.ts freeFallen): a man down is moved across the ground by his ragdoll, under full */
export function freeFallenOn(mode: PhysicsMode): boolean {
  return mode === "full";
}

/** Impact damage (phase 4c, physics/impact.ts): blows scaled by closing speed and the head under full */
export function impactFor(mode: PhysicsMode): "off" | "shadow" | "on" {
  return mode === "full" ? "on" : "off";
}

/** Balance from the stance (phase 4b, physics/balance.ts): it decides topples under full */
export function balanceFor(mode: PhysicsMode): "off" | "shadow" | "on" {
  return mode === "full" ? "on" : "off";
}

/**
 * Physical swings (physics/swings.ts): every weapon a body by default; ?swings=off is the clock's battle. ?swings=on lands a followed blow when its stroke meets the man, on the part it
 * met; ?swings=shadow only logs. Under full only.
 */
export function swingsFor(mode: PhysicsMode): "off" | "shadow" | "on" | "body" {
  if (mode !== "full" || typeof location === "undefined") return "off";
  const query = new URLSearchParams(location.search), asked = query.get("swings");
  // The default since 2026-12-14 (the user's sign-off): every man's weapon a body, which needs the soft living (?soft=0 is the clock's battle)
  if (asked === null) return query.get("soft") === "0" ? "off" : "body";
  return asked === "on" || asked === "shadow" || asked === "body" ? asked : asked === "all" ? "body" : "off";
}

/**
 * The soft living (physics/ragdolls.ts soft): standing men are drawn from sprung bodies; the battle is unchanged. On under full since
 * 2026-12-13 (the user's sign-off, once the frame rate allowed it); ?soft=0 draws the stiff living, and under any other mode it is off.
 */
export const softLiving: boolean = physicsMode === "full" && typeof location !== "undefined" && new URLSearchParams(location.search).get("soft") !== "0";
