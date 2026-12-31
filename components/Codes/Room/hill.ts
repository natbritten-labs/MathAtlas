import { MARS_HEIGHT, MARS_WIDTH } from '@/lib/codes/mars';

/** Lamps stand this high, on globes this big. The unit is the space between two lamps in a row. */
export const TALL = 0.95;
export const GLOBE = 0.34;
export const TAN = Math.tan((20 * Math.PI) / 180); // of half the camera's field of view
const LAST = MARS_HEIGHT - 1;

export interface Hill {
  /** Height and distance of each row's globes. The finished camera is at the origin, and looks this much upwards. */
  rows: [number, number][];
  lift: number;
  /** The ground under a row, which may be a fraction, or lie before the first or past the last */
  ground(row: number): [number, number];
  /** How far up the screen the field reaches, −1 to 1 */
  top: number;
}

/**
 * A level field in front, where the bulbs are large, that climbs into a hillside carrying most of the picture.
 * It is worked out backwards from the finished view: how large each row should look, and how high on the
 * screen it should be, for this shape of window.
 */
export function shapeHill(aspect: number): Hill {
  const tall = aspect < 0.85;
  // Space between lamps, as a share of the height of the window
  const widest = (0.985 * aspect) / MARS_WIDTH;
  const [far, middle] = [Math.min(0.0098, widest), Math.min(0.0142, widest * 1.02)];
  const [from, power, front] = tall ? [53, 2.3, 0.050] : [42, 3.8, 0.062];
  const spread = (row: number) => far + ((middle - far) * row) / 60 + front * Math.max(0, (row - from) / (LAST - from)) ** power;
  // How closely the rows follow one another on the screen, compared with the lamps in a row
  const squash = (row: number) => (tall ? 1.02 - 0.42 * (row / LAST) ** 6 : 0.80 - 0.46 * (row / LAST) ** 5);
  const [top, bottom] = tall ? [0.31, -0.84] : [0.47, -0.76];
  const heights = [0];
  for (let r = 0; r < LAST; r++) heights.push(heights[r] + spread(r + 0.5) * squash(r + 0.5));
  const lift = tall ? 0.10 : 0.075;
  const [c, s] = [Math.cos(lift), Math.sin(lift)];
  const rows = heights.map((h, r): [number, number] => {
    const depth = 1 / (2 * TAN * spread(r));
    const up = (top + ((bottom - top) * h) / heights[LAST]) * TAN * depth;
    return [up * c + depth * s, up * s - depth * c];
  });
  const ground = (row: number): [number, number] => {
    if (row >= LAST) {
      const [y, z] = rows[LAST];
      return [y - TALL + 0.012 * (row - LAST), z + (row - LAST)];
    }
    if (row <= 0) {
      const [dy, dz] = [rows[0][0] - rows[1][0], rows[0][1] - rows[1][1]];
      return [rows[0][0] - TALL - row * dy - 0.075 * row * row, rows[0][1] - row * dz];
    }
    const i = Math.min(LAST - 1, Math.floor(row));
    const k = row - i;
    return [rows[i][0] + (rows[i + 1][0] - rows[i][0]) * k - TALL, rows[i][1] + (rows[i + 1][1] - rows[i][1]) * k];
  };
  return { rows, lift, ground, top };
}
