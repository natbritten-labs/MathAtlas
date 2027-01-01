import { ROTATION_CLASSES } from '@/lib/simple-groups/icosahedral';

/** How far behind the jewel the other fifty-nine hang, and the wall behind them */
export const FAR = 30;
export const WALL = FAR + 3.2;
/** From one to the next */
const ACROSS = 4.15, DOWN = 4.0;

interface Hanging { x: number; y: number; z: number; /** where its chain begins */ top: number }
export interface Layout {
  /** In the order of ROTATIONS. The first belongs to the jewel in front. */
  spots: Hanging[];
  /** A niche for each family: centre, and half its width and height */
  bays: [number, number, number, number][];
  rise: number;
  width: number; height: number; middle: number;
}

/** Hang each family in its own niche. `cells` gives the number in each column, or in each row on a tall screen. */
export function hang(tall: boolean): Layout {
  const spots: Hanging[] = [], bays: Layout['bays'] = [];
  const place = (family: number, cells: number[], cx: number, cy: number, byRow: boolean) => {
    const members = ROTATION_CLASSES[family].members, most = Math.max(...cells);
    const [w, h] = byRow ? [most, cells.length] : [cells.length, most];
    const rise = tall ? 1.6 : 2.6;
    const half: [number, number] = [(w * ACROSS) / 2 + 0.35, tall ? (h * DOWN) / 2 + 0.55 : 11.4];
    bays[family] = [cx, cy, ...half];
    let i = 0;
    cells.forEach((n, c) => {
      for (let k = 0; k < n; k++) {
        const u = byRow ? k - (n - 1) / 2 : c - (cells.length - 1) / 2;
        // In a tall niche the columns follow the arch
        const gap = tall ? DOWN : n === 5 ? 4.25 : 5.05;
        const v = byRow ? (cells.length - 1) / 2 - c : (n - 1) / 2 - k;
        const arch = tall ? 0 : (n === 5 ? 0.5 : 1.15) * (c % 2 ? 1 : -1);
        const [x, y] = [cx + u * ACROSS, cy + v * gap + (tall ? -0.2 : arch - 0.7)];
        const wave = Math.sin(members[i] * 2.4) * (tall ? 1 : 2.2);
        // A little closer together, since they hang in front of the wall and look larger
        spots[members[i]] = { x: x * 0.965, y: y * 0.965, z: -FAR + wave * 0.9, top: (k && !byRow) || (c && byRow) ? (y + gap) * 0.965 - 1.86 : cy + half[1] - rise * (u / (w / 2)) ** 2 * 0.8 };
        i++;
      }
    });
  };
  if (tall) {
    place(1, [8, 7], 0, 13.9, true);
    place(3, [4, 4, 4], -10.5, 0, false);
    place(4, [4, 4, 4], 10.5, 0, false);
    place(2, [7, 7, 6], 0, -15.9, true);
    bays[0] = [0, 0, 3.0, 8.55];
  } else {
    place(3, [4, 4, 4], -28.6, 0, false);
    place(1, [4, 4, 4, 3], -12.6, 0, false);
    place(2, [5, 5, 5, 5], 12.6, 0, false);
    place(4, [4, 4, 4], 28.6, 0, false);
    bays[0] = [0, 0, 3.05, 11.4];
  }
  spots[0] = { x: 0, y: 0, z: -FAR, top: bays[0][3] };
  return { spots, bays, rise: tall ? 1.6 : 2.6, ...(tall ? { width: 36, height: 42.5, middle: -2.0 } : { width: 73, height: 24, middle: 0 }) };
}
