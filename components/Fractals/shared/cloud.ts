import { blankImage } from './image';
import { rgb } from './kit';

/** A canvas-sized picture of many points, each a dot of `size` device pixels in the colour of its group. Later points cover earlier ones. */
export function cloudPicture(width: number, height: number, points: ArrayLike<number>, group: ArrayLike<number>, colours: readonly string[], x: (v: number) => number, y: (v: number) => number, size = 1): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = blankImage(canvas.width, canvas.height);
  if (!img) return null;
  const table = colours.map(rgb);
  for (let k = 0; k < group.length; k++) {
    const [px, py] = [Math.floor(x(points[2 * k])), Math.floor(y(points[2 * k + 1]))];
    const c = table[group[k] % table.length];
    for (let v = py; v < py + size; v++) {
      for (let u = px; u < px + size; u++) {
        if (u < 0 || v < 0 || u >= canvas.width || v >= canvas.height) continue;
        const at = 4 * (v * canvas.width + u);
        img.data[at] = c[0];
        img.data[at + 1] = c[1];
        img.data[at + 2] = c[2];
        img.data[at + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
