// Rule 3 of docs/physics-plan.md: physics never draws from the battle's Math.random. Anything physics builds runs inside withOwnRandom,
// including plain mesh building: Babylon names each new Geometry with Tools.RandomId(), which calls Math.random (the debug overlay's
// wireframes alone shifted a seeded battle).

/** A small seeded generator (mulberry32) */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const own = seededRandom(0x5ba9e);

/** Runs `build` with Math.random swapped for physics' own generator, and puts the battle's back after */
export function withOwnRandom<T>(build: () => T, random: () => number = own): T {
  const battle = Math.random;
  Math.random = random;
  try {
    return build();
  } finally {
    Math.random = battle;
  }
}
