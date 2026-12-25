// The quicker search of fit.mjs and breakeven.mjs (--known): where a unit's margin is what it should be, by how the margin moves with x.
// x is how much stronger he is made, as a logarithm: ln f for a fit, ln (own price / price) for a price. Over the fits of December 2026 the margin
// went up by about 1 for each 1 of ln f (from 0.4 to 1.5, by unit), so the first score lands near and one or two more settle it.
//   at(x): the margin there; target; known: the margin at 0, a score already taken; steps: at most so many scores; near: close enough
export async function bySlope(at, { target, known, steps, near }) {
  const pts = [[0, known - target]]; // x, and how far off the target the margin is there
  const nearest = () => [...pts].sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
  const guess = () => {
    const over = nearest().find((p) => p[1] > 0), under = nearest().find((p) => p[1] <= 0);
    if (over && under) return over[0] - (over[1] * (over[0] - under[0])) / (over[1] - under[1]);
    const [a, b] = nearest(), k = b && Math.abs(a[0] - b[0]) > 0.02 ? (a[1] - b[1]) / (a[0] - b[0]) : 1;
    return a[0] - Math.max(-0.9, Math.min(0.9, a[1] / Math.max(0.3, Math.min(2.5, k))));
  };
  for (let i = 0; i < steps; i++) {
    const x = guess(), m = await at(x);
    if (Number.isNaN(m)) break;
    pts.push([x, m - target]);
    if (Math.abs(m - target) <= near) break;
  }
  // one score is off by 0.02 or so, so the answer is read from the line through the scores close about the target, not from the best of them alone
  // (those farther off are left out: the margin bends, and they pulled the line aside)
  const close = pts.filter((p) => Math.abs(p[1]) < 0.12), mean = (i) => close.reduce((s, p) => s + p[i], 0) / close.length, mx = mean(0), my = mean(1);
  const sxx = close.reduce((s, p) => s + (p[0] - mx) ** 2, 0), k = close.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx, [best] = nearest();
  const line = close.length > 2 && sxx > 0.002 && k > 0.2 ? mx - my / k : best[0];
  return Math.abs(line - best[0]) < 0.15 ? line : best[0];
}
