/**
 * Web Worker for ZetaDomainColoring pixel computation.
 * Self-contained — all math functions are inlined to avoid import resolution
 * issues in worker bundles.
 */

// --- Inlined from lib/number-theory/zeta.ts ---

function zetaComplex(
  s: { re: number; im: number },
  terms: number
): { re: number; im: number } {
  let etaRe = 0;
  let etaIm = 0;
  for (let n = 0; n < terms; n++) {
    const sign = n % 2 === 0 ? 1 : -1;
    const logN = Math.log(n + 1);
    const magnitude = Math.exp(-s.re * logN);
    const angle = -s.im * logN;
    etaRe += sign * magnitude * Math.cos(angle);
    etaIm += sign * magnitude * Math.sin(angle);
  }

  const log2 = Math.LN2;
  const powRe = (1 - s.re) * log2;
  const powIm = -s.im * log2;
  const twoMag = Math.exp(powRe);
  const twoAngle = powIm;
  const denomRe = 1 - twoMag * Math.cos(twoAngle);
  const denomIm = -twoMag * Math.sin(twoAngle);

  const denomNorm = denomRe * denomRe + denomIm * denomIm;
  if (denomNorm < 1e-15) return { re: NaN, im: NaN };

  return {
    re: (etaRe * denomRe + etaIm * denomIm) / denomNorm,
    im: (etaIm * denomRe - etaRe * denomIm) / denomNorm,
  };
}

// --- Inlined from ZetaDomainColoring.tsx ---

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  const sector = Math.floor(h * 6) % 6;
  if (sector === 0) { r = c; g = x; }
  else if (sector === 1) { r = x; g = c; }
  else if (sector === 2) { g = c; b = x; }
  else if (sector === 3) { g = x; b = c; }
  else if (sector === 4) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

// --- Worker message handler ---

addEventListener('message', (e: MessageEvent) => {
  const msg = e.data;
  if (msg.type !== 'compute') return;

  const { generation, width, height, bounds, terms } = msg;
  const { xMin, xMax, yMin, yMax } = bounds;

  const buffer = new Uint8ClampedArray(width * height * 4);

  for (let px = 0; px < width; px++) {
    for (let py = 0; py < height; py++) {
      const re = xMin + (px / width) * (xMax - xMin);
      const im = yMax - (py / height) * (yMax - yMin);

      const z = zetaComplex({ re, im }, terms);

      const arg = Math.atan2(z.im, z.re);
      const mag = Math.sqrt(z.re * z.re + z.im * z.im);

      const hue = ((arg / (2 * Math.PI)) + 1) % 1;
      const brightness = 1 - 1 / (1 + Math.pow(mag, 0.3));

      const [r, g, b] = hslToRgb(hue, 0.8, brightness * 0.5 + 0.25);

      const idx = (py * width + px) * 4;
      buffer[idx] = r;
      buffer[idx + 1] = g;
      buffer[idx + 2] = b;
      buffer[idx + 3] = 255;
    }
  }

  const arrayBuffer = buffer.buffer as ArrayBuffer;
  postMessage(
    { type: 'result', generation, buffer: arrayBuffer, width, height },
    { transfer: [arrayBuffer] }
  );
});
