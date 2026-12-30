import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type React from 'react';
import { vi } from 'vitest';

const ROOT = join(process.cwd(), 'components/RealAnalysis');

/** Every demo of the module as [folder, name], read from disk so that a new one cannot be forgotten. */
export const DEMOS: [string, string][] = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== 'shared' && d.name !== 'Room')
  .flatMap((d) => readdirSync(join(ROOT, d.name)).filter((f) => f.endsWith('.tsx')).map((f): [string, string] => [d.name, f.replace('.tsx', '')]));

export async function loadDemo(folder: string, name: string): Promise<React.ComponentType> {
  const file = (await import(`../../components/RealAnalysis/${folder}/${name}.tsx`)) as Record<string, React.ComponentType>;
  return file[name];
}

/** A canvas that accepts every call, so that the drawing code runs too. */
export function drawForReal() {
  vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} rect() {} arc() {} closePath() {} });
  const plain = { getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), measureText: () => ({ width: 20 }), getImageData: (_: number, __: number, w: number, h: number) => ({ data: new Uint8ClampedArray(4 * w * h) }), createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(4 * w * h), width: w, height: h }), createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }) };
  const ctx = new Proxy(plain as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : () => undefined), set: (t, k, v) => ((t[k] = v), true) });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => (kind === '2d' ? ctx : null)) as never);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(700);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
}
