/**
 * Random domino coverings of the Aztec diamond, every one equally likely, grown one size at a time (Elkies,
 * Kuperberg, Larsen and Propp, 1992): dominoes about to collide vanish, the others slide one step, and each empty
 * square of four cells is filled by two dominoes with the toss of a coin.
 */
export const NORTH = 0;
export const EAST = 1;
export const SOUTH = 2;
export const WEST = 3;
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

/** Top left cell and direction of each domino. North and south ones lie flat, east and west ones stand. */
export interface Domino {
  x: number;
  y: number;
  way: number;
}
/** Cells of the diamond of order n have x and y from −n to n − 1. */
export const inDiamond = (n: number, x: number, y: number) => Math.abs(x + 0.5) + Math.abs(y + 0.5) <= n;

export function growDiamond(n: number, dominoes: readonly Domino[], rand: () => number): Domino[] {
  const size = 2 * n + 4;
  const key = (x: number, y: number) => (y + n + 2) * size + x + n + 2;
  const at = new Map(dominoes.map((d) => [key(d.x, d.y), d.way]));
  const kept = dominoes.filter(({ x, y, way }) => {
    if (way === NORTH) return at.get(key(x, y - 1)) !== SOUTH;
    if (way === SOUTH) return at.get(key(x, y + 1)) !== NORTH;
    if (way === WEST) return at.get(key(x - 1, y)) !== EAST;
    return at.get(key(x + 1, y)) !== WEST;
  });
  const next = kept.map(({ x, y, way }) => ({ x: x + DX[way], y: y + DY[way], way }));
  const full = new Uint8Array(size * size);
  const cover = ({ x, y, way }: Domino) => {
    full[key(x, y)] = 1;
    full[way === NORTH || way === SOUTH ? key(x + 1, y) : key(x, y + 1)] = 1;
  };
  next.forEach(cover);
  const m = n + 1;
  for (let y = -m; y < m; y++) {
    for (let x = -m; x < m; x++) {
      if (!inDiamond(m, x, y) || full[key(x, y)]) continue;
      const pair = rand() < 0.5 ? [{ x, y, way: NORTH }, { x, y: y + 1, way: SOUTH }] : [{ x, y, way: WEST }, { x: x + 1, y, way: EAST }];
      pair.forEach(cover);
      next.push(...pair);
    }
  }
  return next;
}
