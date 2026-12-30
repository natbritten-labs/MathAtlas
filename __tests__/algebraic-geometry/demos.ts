import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type React from 'react';
import { vi } from 'vitest';

const ROOT = join(process.cwd(), 'components/AlgebraicGeometry');

/** Every demo of the module as [folder, name], read from disk so that a new one cannot be forgotten. */
export const DEMOS: [string, string][] = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== 'shared' && d.name !== 'Room')
  .flatMap((d) => readdirSync(join(ROOT, d.name)).map((f): [string, string] => [d.name, f.replace('.tsx', '')]));

export async function loadDemo(folder: string, name: string): Promise<React.ComponentType> {
  const file = (await import(`../../components/AlgebraicGeometry/${folder}/${name}.tsx`)) as Record<string, React.ComponentType>;
  return file[name];
}

const spoilt: string[] = [];
/** A 2D canvas that draws nothing and remembers every call that was handed NaN or an infinite number. */
function strictContext(canvas: HTMLCanvasElement) {
  const kept: Record<string, unknown> = { canvas };
  const gradient = { addColorStop: () => {} };
  return new Proxy(kept, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) spoilt.push(`${key}(${args.join(', ')})`);
        if (key === 'measureText') return { width: 8 * String(args[0]).length };
        if (key.startsWith('create') && key !== 'createImageData') return gradient;
        if (key === 'createImageData' || key === 'getImageData') {
          const [w, h] = (key === 'getImageData' ? args.slice(2) : args) as number[];
          return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
        }
        return undefined;
      };
    },
    set(target, key: string, value) {
      if (typeof value === 'number' && !Number.isFinite(value)) spoilt.push(`${key} = ${value}`);
      target[key] = value;
      return true;
    },
  });
}
/** What a browser has and the test page lacks. `graphics: false` leaves out every kind of canvas. */
export function stubBrowser({ graphics = true } = {}) {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, kind: string) {
    return (graphics && kind === '2d' ? strictContext(this) : null) as never;
  });
}
/** Calls with impossible numbers since the last look. */
export const takeSpoilt = () => spoilt.splice(0);
