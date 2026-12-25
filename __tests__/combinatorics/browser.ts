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
    if (context) {
      context.getTransform = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) as DOMMatrix;
      // Gradients refuse what a browser would: places that are not finite and stops outside 0 to 1.
      const gradient = (...at: number[]) => {
        if (!at.every(Number.isFinite)) throw new Error(`gradient at ${at.join()}`);
        return { addColorStop: (stop: number) => { if (!(stop >= 0 && stop <= 1)) throw new Error(`gradient stop ${stop}`); } } as unknown as CanvasGradient;
      };
      context.createLinearGradient = gradient;
      context.createRadialGradient = gradient;
    }
    return context;
  } as typeof HTMLCanvasElement.prototype.getContext;
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
}
