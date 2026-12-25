import { vi } from 'vitest';

/** Numbers that a canvas quietly ignores or refuses, met since the last call of `complaints`. */
const met: string[] = [];
export const complaints = () => met.splice(0);

let calls = 0;
/** How many times anything has been drawn, to be sure that the drawing code did run. */
export const callsMade = () => calls;

const MEASURES = new Set(['measureText']);

/** A drawing context that draws nothing and writes down every call a real one could not carry out. */
function context(canvas: HTMLCanvasElement) {
  const state: Record<string, unknown> = { canvas };
  return new Proxy(state, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        calls++;
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) met.push(`${key}(${args.join(', ')})`);
        if (key === 'arc' && (args[2] as number) < 0) met.push(`arc of radius ${args[2]}`);
        if (MEASURES.has(key)) return { width: String(args[0]).length * 7 };
        if (key === 'createImageData' || key === 'getImageData') {
          const [w, h] = (key === 'createImageData' ? args : args.slice(2)) as number[];
          return { width: w, height: h, data: new Uint8ClampedArray(Math.max(0, w * h * 4)) };
        }
        if (key.startsWith('create')) return { addColorStop() {} };
        return undefined;
      };
    },
    set(target, key: string, value) {
      if (typeof value === 'number' && !Number.isFinite(value)) met.push(`${key} = ${value}`);
      if (typeof value === 'string' && /NaN|undefined|Infinity/.test(value)) met.push(`${key} = ${value}`);
      target[key] = value;
      return true;
    },
  });
}

/** Give every canvas a size and a context, so that the drawing code of a demo really runs. */
export function installFakeCanvas(width = 360, height = 300) {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) { return context(this) as never; });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(height);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height, toJSON() {} });
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal('ImageData', class {
    constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
  });
}
