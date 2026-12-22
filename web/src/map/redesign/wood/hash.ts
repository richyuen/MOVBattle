/** A repeatable 0..1 value for (a, b): the set's only source of variety */
export function hash(a: number, b = 0): number {
  const s = Math.sin(a * 12.9898 + b * 78.233 + 0.5) * 43758.5453;
  return s - Math.floor(s);
}
