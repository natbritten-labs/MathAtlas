/**
 * A canvas for jsdom that draws nothing and refuses coordinates that are not finite numbers. Without it the demos skip
 * their drawing code in tests.
 */
export function pretendCanvas(width = 600) {
  const ctx: CanvasRenderingContext2D = new Proxy({} as Record<string, unknown>, {
    get(kept, name: string) {
      if (name in kept) return kept[name];
      if (name === 'createImageData' || name === 'getImageData') return (...a: number[]) => {
        const [w, h] = a.slice(-2);
        return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
      };
      if (name === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (name === 'canvas') return { width, height: 400, clientWidth: width, clientHeight: 400 };
      if (name === 'measureText') return (s: string) => ({ width: s.length * 7 });
      if (/^create.*Gradient$/.test(name)) return () => ({ addColorStop() {} });
      return (...a: unknown[]) => {
        for (const v of a) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${name} was given ${v}`);
      };
    },
    set(kept, name: string, value) {
      if (typeof value === 'number' && !Number.isFinite(value)) throw new Error(`${name} was set to ${value}`);
      kept[name] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  HTMLCanvasElement.prototype.getContext = ((kind: string) => (kind === '2d' ? ctx : null)) as typeof HTMLCanvasElement.prototype.getContext;
  class Quiet {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.assign(globalThis, { ResizeObserver: Quiet, IntersectionObserver: Quiet });
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => width });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 400 });
}
