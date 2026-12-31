/**
 * The two faces of a coin from a country that does not exist: a sun with waving rays on
 * one, a tree with its roots on the other, and round both an inscription in letters
 * that mean nothing. Drawn as a height, then turned into slopes for the shader.
 */

type Pen = CanvasRenderingContext2D;

function legend(c: Pen, size: number, count: number, seed: number, from: number, to: number) {
  let s = seed;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const r = 0.374 * size;
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * (i + 0.5)) / count;
    c.save();
    c.rotate(a);
    c.translate(0, -r);
    const [w, h] = [0.015 * size, 0.021 * size];
    c.beginPath();
    const post = next() < 0.5 ? -w : 0;
    c.moveTo(post, -h);
    c.lineTo(post, h);
    for (let k = 0; k < 2; k++) {
      const [y, kind] = [-h + 2 * h * Math.round(next() * 2) / 2, next()];
      if (kind < 0.4) { c.moveTo(-w, y); c.lineTo(w, y); }
      else if (kind < 0.7) { c.moveTo(post, y); c.lineTo(w, -y * 0.4); }
      else { c.moveTo(w * 0.9, y * 0.4); c.arc(0, y * 0.4, w * 0.9, 0, Math.PI * (next() < 0.5 ? 1 : 2)); }
    }
    c.stroke();
    c.restore();
  }
}

function beads(c: Pen, size: number) {
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * 2 * Math.PI;
    c.beginPath();
    c.arc(0.425 * size * Math.cos(a), 0.425 * size * Math.sin(a), 0.0068 * size, 0, 7);
    c.fill();
  }
}

function sun(c: Pen, size: number) {
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * Math.PI;
    const long = i % 2 ? 0.235 : 0.305;
    const at = (r: number, b: number): [number, number] => [r * size * Math.cos(a + b), r * size * Math.sin(a + b)];
    c.moveTo(...at(0.13, -0.15));
    c.bezierCurveTo(...at(0.18, -0.16), ...at(0.2, 0.1), ...at(long, 0));
    c.bezierCurveTo(...at(0.225, 0.17), ...at(0.19, 0.02), ...at(0.13, 0.15));
  }
  c.fill();
  c.beginPath();
  c.arc(0, 0, 0.115 * size, 0, 7);
  c.fill();
  // An eight-petalled rose in the middle
  c.globalCompositeOperation = 'destination-out';
  c.lineWidth = 0.006 * size;
  c.beginPath();
  c.arc(0, 0, 0.094 * size, 0, 7);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * Math.PI;
    c.moveTo(0, 0);
    c.quadraticCurveTo(0.06 * size * Math.cos(a - 0.5), 0.06 * size * Math.sin(a - 0.5), 0.086 * size * Math.cos(a), 0.086 * size * Math.sin(a));
    c.quadraticCurveTo(0.06 * size * Math.cos(a + 0.5), 0.06 * size * Math.sin(a + 0.5), 0, 0);
  }
  c.stroke();
  c.globalCompositeOperation = 'source-over';
}

function tree(c: Pen, size: number) {
  const leaf = (x: number, y: number, a: number, r: number) => {
    c.beginPath();
    c.ellipse(x, y, r, r * 0.5, a, 0, 7);
    c.fill();
  };
  const grow = (x: number, y: number, a: number, long: number, thick: number, depth: number, roots: boolean) => {
    const [u, v] = [x + long * Math.cos(a), y + long * Math.sin(a)];
    c.lineWidth = thick;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 0.5 * long * Math.cos(a + 0.18), y + 0.5 * long * Math.sin(a + 0.18), u, v);
    c.stroke();
    if (!depth) { if (!roots) leaf(u, v, a, 0.0165 * size); return; }
    const open = roots ? 0.42 : 0.5;
    grow(u, v, a - open, long * 0.76, thick * 0.66, depth - 1, roots);
    grow(u, v, a + open * 0.92, long * 0.74, thick * 0.66, depth - 1, roots);
    if (!roots && depth > 1) leaf(u + 0.02 * size * Math.cos(a), v + 0.02 * size * Math.sin(a), a, 0.013 * size);
  };
  grow(0, 0.1 * size, -Math.PI / 2, 0.115 * size, 0.03 * size, 5, false);
  for (const a of [0.35, 1.15, 1.95, 2.8]) grow(0, 0.115 * size, a, 0.07 * size, 0.013 * size, 2, true);
  c.fillRect(-0.19 * size, 0.118 * size, 0.38 * size, 0.008 * size);
}

/** Three passes of a box are nearly a bell curve. Canvas filters are missing in some browsers. */
function blur(from: Float32Array, size: number, r: number): Float32Array {
  let a = from.slice();
  let b = new Float32Array(a.length);
  for (let pass = 0; pass < 6; pass++) {
    // Along the rows, writing columns, so that the next pass does the other direction
    for (let y = 0; y < size; y++) {
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += a[y * size + Math.max(0, x)];
      for (let x = 0; x < size; x++) {
        b[x * size + y] = sum / (2 * r + 1);
        sum += a[y * size + Math.min(size - 1, x + r + 1)] - a[y * size + Math.max(0, x - r)];
      }
    }
    [a, b] = [b, a];
  }
  return a;
}

/** Slopes in red and green, height in blue, scratches and wear in alpha. The sun is on the left half, the tree on the right. */
export function strikeFaces(size: number): { data: Uint8Array; width: number; height: number } {
  const data = new Uint8Array(size * size * 2 * 4);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  [sun, tree].forEach((art, side) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, size, size);
    c.translate(size / 2, size / 2);
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = c.fillStyle = '#fff';
    art(c, size);
    c.lineWidth = 0.0065 * size;
    beads(c, size);
    if (side) legend(c, size, 22, 91, -2.15, 2.15);
    else legend(c, size, 34, 37, 0, 2 * Math.PI);
    const ink = c.getImageData(0, 0, size, size).data;
    const flat = new Float32Array(size * size);
    for (let i = 0; i < flat.length; i++) flat[i] = ink[i * 4 + 3] / 255;
    const px = size / 768;
    const fine = blur(flat, size, Math.max(1, Math.round(1.2 * px)));
    const broad = blur(flat, size, Math.max(2, Math.round(5 * px)));
    // Scratches, on their own
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, size, size);
    let s = 5 + side;
    const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const [x, y, a, long] = [next() * size, next() * size, next() * 6.3, (0.02 + 0.16 * next() ** 3) * size];
      c.globalAlpha = 0.15 + 0.6 * next() ** 2;
      c.lineWidth = (0.5 + 0.9 * next()) * px;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 0.5 * long * Math.cos(a + 0.2), y + 0.5 * long * Math.sin(a + 0.2), x + long * Math.cos(a), y + long * Math.sin(a));
      c.stroke();
    }
    c.globalAlpha = 1;
    const worn = c.getImageData(0, 0, size, size).data;
    const height = (i: number) => 0.5 * fine[i] + 0.6 * broad[i];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const at = (dx: number, dy: number) => height(Math.min(size - 1, Math.max(0, y + dy)) * size + Math.min(size - 1, Math.max(0, x + dx)));
      const o = (y * size * 2 + x + side * size) * 4;
      const slope = (d: number) => Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, d * 3.4 * px)));
      data[o] = slope(at(-1, 0) - at(1, 0));
      data[o + 1] = slope(at(0, -1) - at(0, 1));
      data[o + 2] = Math.round(255 * Math.min(1, height(i) * 0.95));
      data[o + 3] = worn[i * 4 + 3];
    }
  });
  return { data, width: size * 2, height: size };
}
