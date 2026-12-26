/** Colour scales as 256 colours of four bytes, for the processor and the graphics card alike. */
export function ramp(stops: readonly (readonly [number, string])[]): Uint8Array {
  const out = new Uint8Array(1024);
  const rgb = stops.map(([at, hex]) => [at, parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0;
    while (k < rgb.length - 2 && t > rgb[k + 1][0]) k++;
    const [a, b] = [rgb[k], rgb[k + 1]];
    const f = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)));
    for (let c = 0; c < 3; c++) out[4 * i + c] = Math.round(a[c + 1] + f * (b[c + 1] - a[c + 1]));
    out[4 * i + 3] = 255;
  }
  return out;
}
/** Cold to hot; brightness rises all the way, so it reads without colour too. */
export const EMBER = ramp([[0, '#0b0b26'], [0.18, '#2b1a6b'], [0.38, '#7b2382'], [0.58, '#d24a5e'], [0.76, '#f98f3e'], [0.9, '#fdd46a'], [1, '#fffbe6']]);
/** Below and above a middle value: blue is below, orange above, dark between. */
export const SWING = ramp([[0, '#c8f3ff'], [0.2, '#38bdf8'], [0.38, '#1d4f91'], [0.5, '#0e1030'], [0.62, '#8f3d1f'], [0.8, '#fb923c'], [1, '#fff3d6']]);
export const WATER = ramp([[0, '#02101f'], [0.3, '#07365a'], [0.5, '#0e6f92'], [0.7, '#45b8c4'], [0.88, '#b8efe6'], [1, '#ffffff']]);
export const LEOPARD = ramp([[0, '#f3cf86'], [0.3, '#e2a94e'], [0.45, '#a65f22'], [0.6, '#3a1d12'], [1, '#160b0a']]);
export const REEF = ramp([[0, '#0d1033'], [0.25, '#184b7a'], [0.5, '#1fa39a'], [0.75, '#c9e265'], [1, '#fffbe0']]);
export const FOREST = ramp([[0, '#1d5b3a'], [0.08, '#3c6b2c'], [0.25, '#c2410c'], [0.5, '#fb923c'], [0.62, '#fff2b0'], [0.75, '#7c3a1c'], [1, '#1c1917']]);
export const NERVE = ramp([[0, '#0b0b26'], [0.25, '#20206a'], [0.5, '#5b4be0'], [0.75, '#f472b6'], [1, '#fff1d6']]);

/** Red, green and blue of a scale at t between 0 and 1. */
export function colourAt(scale: Uint8Array, t: number): [number, number, number] {
  const k = 4 * Math.round(255 * (t > 0 ? Math.min(1, t) : 0));
  return [scale[k], scale[k + 1], scale[k + 2]];
}
export const cssAt = (scale: Uint8Array, t: number): string => `rgb(${colourAt(scale, t).join(', ')})`;
