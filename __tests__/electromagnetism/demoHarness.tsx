import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { exerciseDemo } from '../proofs/driveDemo';

/**
 * Mounts demos at phone width with a canvas that records any drawing call given a number that is
 * not finite, or an arc with a negative radius (which browsers reject with an exception), then
 * drives them through all their controls. Demos in space may show their notice that there is no WebGL instead.
 */

const bad: string[] = [];

function recordingContext(canvas: HTMLCanvasElement) {
  const gradient = { addColorStop() {} };
  const methods: Record<string, (...args: unknown[]) => unknown> = {
    measureText: (text) => ({ width: String(text).length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Number(w) * Number(h) * 4) }),
    getImageData: (_x, _y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Number(w) * Number(h) * 4) }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createConicGradient: () => gradient,
    getLineDash: () => [],
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  const state: Record<string, unknown> = { canvas };
  return new Proxy(state, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        if (args.flat().some((a) => typeof a === 'number' && !Number.isFinite(a))) bad.push(`${key}(${args.join(', ')})`);
        if (key === 'arc' && Number(args[2]) < 0) bad.push(`arc with radius ${args[2]}`);
        return methods[key]?.(...args);
      };
    },
    set(target, key: string, value) {
      if (/NaN|Infinity/.test(String(value))) bad.push(`${key} = ${value}`);
      target[key] = value;
      return true;
    },
  });
}

function install() {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.ImageData ??= class {
    data: Uint8ClampedArray;
    constructor(
      public width: number,
      public height: number,
    ) {
      this.data = new Uint8ClampedArray(width * height * 4);
    }
  } as unknown as typeof ImageData;
  // Everything counts as on screen, or the demos that wait to be scrolled to would never start.
  globalThis.IntersectionObserver = class {
    constructor(private callback: IntersectionObserverCallback) {}
    observe(target: Element) {
      this.callback([{ isIntersecting: true, target } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    unobserve() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver;
  const contexts = new WeakMap<object, unknown>();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, kind: string) {
    // No graphics card here, so the demos take their processor paths.
    if (kind !== '2d') return null;
    if (!contexts.has(this)) contexts.set(this, recordingContext(this));
    return contexts.get(this) as never;
  });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(340);
}

/** Let a few animation frames run. */
const frames = () => act(async () => void (await new Promise((r) => setTimeout(r, 60))));

export function testDemos(name: string, demos: Record<string, React.ComponentType>) {
  describe(name, () => {
    beforeAll(install);
    afterAll(() => vi.restoreAllMocks());
    afterEach(cleanup);
    it.each(Object.entries(demos))('%s stays finite through every control', async (_name, Demo) => {
      bad.length = 0;
      const { container, unmount } = render(<Demo />);
      await frames();
      expect(container.querySelector('canvas, svg, [data-webgl-fallback]')).not.toBeNull();
      exerciseDemo(container);
      await frames();
      unmount();
      expect([...new Set(bad)].slice(0, 5)).toEqual([]);
    }, 60000);
  });
}
