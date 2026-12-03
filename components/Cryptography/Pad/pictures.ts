/**
 * The two black-and-white pictures of the two-time pad demo, drawn from code: the words TOP SECRET in a
 * 5 × 7 pixel font, and a five-pointed star in a ring. One byte per pixel, 1 = white, 0 = black, row by row.
 */

export const PIC_W = 72;
export const PIC_H = 48;

/** 5 × 7 glyphs, one string per row, '#' for a lit pixel. */
const GLYPHS: Record<string, string[]> = {
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
};

function drawWord(pixels: Uint8Array, word: string, top: number, scale: number) {
  const width = word.length * 6 * scale - scale;
  const left = Math.floor((PIC_W - width) / 2);
  [...word].forEach((ch, k) => {
    const glyph = GLYPHS[ch];
    if (!glyph) return;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] !== '#') continue;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const x = left + (k * 6 + c) * scale + dx;
            const y = top + r * scale + dy;
            if (x >= 0 && x < PIC_W && y >= 0 && y < PIC_H) pixels[y * PIC_W + x] = 1;
          }
        }
      }
    }
  });
}

/** TOP over SECRET, white on black. */
export function topSecretPicture(): Uint8Array {
  const pixels = new Uint8Array(PIC_W * PIC_H);
  drawWord(pixels, 'TOP', 6, 2);
  drawWord(pixels, 'SECRET', 26, 2);
  return pixels;
}

/** A five-pointed star inside a ring, white on black. */
export function starPicture(): Uint8Array {
  const pixels = new Uint8Array(PIC_W * PIC_H);
  const cx = PIC_W / 2;
  const cy = PIC_H / 2;
  const outer = 19;
  const inner = 7.5;
  const vertices: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    vertices.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  const inside = (x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
      const [xi, yi] = vertices[i];
      const [xj, yj] = vertices[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  for (let y = 0; y < PIC_H; y++) {
    for (let x = 0; x < PIC_W; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const d = Math.hypot(px - cx, py - cy);
      if (inside(px, py) || (d >= 21 && d <= 23.5)) pixels[y * PIC_W + x] = 1;
    }
  }
  return pixels;
}
