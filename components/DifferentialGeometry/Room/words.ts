/** What the room says. The oranges here are 8 cm across, so one radius is 4 cm. */
export const CM = 4;

export const OPENING: [number, string][] = [
  [0.8, 'An orange in the light of a window. Its skin curves the same way all over, like a ball’s.'],
  [6.5, 'A knife goes round and round it. The peel becomes one long strip, 2 cm wide.'],
  [12.5, 'The orange rolls away without slipping, and leaves its peel flat on the cloth behind it.'],
  [20, 'Almost flat. The edges of the strip have come out 3% too short for the table, so they split.'],
  [27.5, 'Gauss published the reason in 1827: bending a surface cannot change its Gaussian curvature. A ball has some, and a table has none.'],
  [36, 'Drag to roll the orange back over its peel. Tap an orange in three places for a triangle.'],
];
export const HINT = OPENING[OPENING.length - 1][1];

const percent = (x: number) => { const p = 100 * x; return `${p < 1.95 ? p.toFixed(1) : Math.round(p)}%`; };
export const centimetres = (x: number) => { const c = x * CM; return `${c < 9.95 ? c.toFixed(1).replace(/\.0$/, '') : Math.round(c)} cm`; };

export const measured = (width: number, long: number, short: number) =>
  `Strip ${centimetres(width)} wide and ${centimetres(long)} long. Edges ${percent(short)} too short.`;

export function newCut(width: number, short: number): string {
  if (width < 0.4) return `Another orange, cut ${centimetres(width)} wide. The edges come out only ${percent(short)} too short, and the thinner the strip, the closer it comes to a curve called the Euler spiral.`;
  if (width > 1) return `Another orange, cut ${centimetres(width)} wide. Now the edges are ${percent(short)} too short, and the peel tears open as it is pressed flat.`;
  return `Another orange, cut ${centimetres(width)} wide. The edges come out ${percent(short)} too short.`;
}
export function onPeel(along: number, bend: number): string {
  const how = bend > 12
    ? 'it is almost straight, because here it ran round the widest part of the orange'
    : `it bends like a circle ${centimetres(bend)} in radius, exactly as much as it turned within the skin of the orange`;
  return `This is ${centimetres(along)} along the strip. Pressed flat, ${how}.`;
}
export const pinned = (count: number) => (count === 1 ? 'One pin. Tap this orange twice more.' : 'A thread pulled tight takes the shortest way, part of a great circle. Tap once more.');
export const summed = (total: number, area: number) =>
  `The angles add up to ${total}°, which is ${total - 180}° more than on a flat table. The bigger the triangle, the more it is: this one covers ${area < 9.95 ? area.toFixed(1) : Math.round(area)} cm².`;
export const angles = (a: number[]) => `${a.join('° + ')}° = ${a.reduce((x, y) => x + y)}°`;
export const PAPER = 'Paper rolls into a tube without stretching anywhere. For the ant that lives in it nothing has changed, and the angles of its triangle still add up to 180°.';
