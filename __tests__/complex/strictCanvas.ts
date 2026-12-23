import { vi } from 'vitest';

/**
 * jsdom has no canvas, so the drawing code of a demo would go untested. This stand-in accepts every
 * call and throws if a coordinate or size is not a finite number. There is no WebGL either, so
 * portraits take the processor's path.
 */
export function installStrictCanvas() {
  const drawn = { calls: 0 };
  const context = (canvas: HTMLCanvasElement) => new Proxy({ canvas } as Record<string | symbol, unknown>, {
    get(target, name) {
      if (name in target) return target[name];
      return (...args: unknown[]) => {
        drawn.calls++;
        for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`canvas.${String(name)}(${args.join(', ')})`);
        if (name === 'measureText') return { width: 7 * String(args[0]).length };
        if (name === 'createImageData') return { data: new Uint8ClampedArray(4 * (args[0] as number) * (args[1] as number)) };
        return undefined;
      };
    },
    set(target, name, value) {
      if (typeof value === 'number' && !Number.isFinite(value)) throw new Error(`canvas.${String(name)} = ${value}`);
      target[name] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, kind: string) {
    return kind === '2d' ? (context(this) as never) : null;
  } as never);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(120);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(120);
  return drawn;
}
