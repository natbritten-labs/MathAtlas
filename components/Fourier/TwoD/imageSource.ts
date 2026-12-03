'use client';

/** Turning an uploaded picture into a square grayscale grid for the 2D demos. */

/** Load an image file, centre-crop it to a square, scale to n × n and return luminance in [0, 1]. */
export async function loadImageFile(file: File, n: number): Promise<Float64Array> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2D context');
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, n, n);
    const data = ctx.getImageData(0, 0, n, n).data;
    const out = new Float64Array(n * n);
    for (let i = 0; i < n * n; i++) {
      out[i] = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Paint a soft round brush of the given radius (in grid cells) into a grid, along a segment. */
export function brushStroke(
  grid: Float64Array,
  n: number,
  from: [number, number],
  to: [number, number],
  radius: number,
  value: number,
): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / Math.max(1, radius / 2)));
  for (let s = 0; s <= steps; s++) {
    const cx = from[0] + ((to[0] - from[0]) * s) / steps;
    const cy = from[1] + ((to[1] - from[1]) * s) / steps;
    const r = Math.ceil(radius);
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(n - 1, Math.ceil(cy + r)); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(n - 1, Math.ceil(cx + r)); x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > radius) continue;
        const a = Math.min(1, (radius - d) / 1.5);
        const i = y * n + x;
        grid[i] = grid[i] + (value - grid[i]) * a;
      }
    }
  }
}
