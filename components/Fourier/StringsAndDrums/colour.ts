/**
 * A diverging colour map for displacements: sky blue below the rest position, near-black at
 * rest (so nodal lines show dark) and amber above. 256 RGB entries, for paintGrid.
 */
export const DIVERGING: Uint8ClampedArray = (() => {
  const lut = new Uint8ClampedArray(256 * 3);
  const below = [56, 189, 248];
  const rest = [14, 14, 30];
  const above = [251, 191, 36];
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    const [from, to, u] = t < 0.5 ? [below, rest, t / 0.5] : [rest, above, (t - 0.5) / 0.5];
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = from[c] + (to[c] - from[c]) * u;
  }
  return lut;
})();
