import { vi } from 'vitest';
import { installStrictCanvas } from '../complex/strictCanvas';

/**
 * The parts of a browser the demos draw with and jsdom lacks: a canvas that refuses coordinates
 * which are not finite, with an untransformed page, and an observer of sizes that never reports.
 */
export function installBrowser() {
  installStrictCanvas();
  const strict = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string) => CanvasRenderingContext2D | null;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
    const context = strict.call(this, kind);
    if (context) context.getTransform = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) as DOMMatrix;
    return context;
  } as typeof HTMLCanvasElement.prototype.getContext;
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
}
