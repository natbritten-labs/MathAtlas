/** The sliders run over 1/p, so that p = ∞ is an ordinary place, and duality is a reflection about 1/2. */
export const fromInverse = (inv: number) => (inv <= 0 ? Infinity : 1 / inv);
export const showP = (p: number) => (p === Infinity ? '∞' : Number.isInteger(Number(p.toFixed(6))) ? String(Math.round(p)) : p.toFixed(2));
