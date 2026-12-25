import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';
import { DEMOS, loadDemo } from './demos';
import { callsMade, complaints, installFakeCanvas } from './fakeCanvas';

beforeAll(() => installFakeCanvas());
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterEach(cleanup);

// Four files, so that the parts run side by side.
describe('every demo survives every control', () => {
  it.each(DEMOS.filter((_, i) => i % 4 === 1))('%s/%s', async (folder, name) => {
    const Demo = await loadDemo(folder, name);
    const before = callsMade();
    exerciseComponent(Demo);
    const { container } = render(<Demo />);
    for (const canvas of Array.from(container.querySelectorAll<HTMLCanvasElement>('canvas[tabindex]'))) {
      for (const [x, y] of [[180, 150], [2, 2], [358, 298], [358, 2], [90, 200]]) {
        fireEvent.pointerDown(canvas, { clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true });
        fireEvent.pointerMove(canvas, { clientX: x + 7, clientY: y - 5, buttons: 1, pointerId: 1, isPrimary: true });
        fireEvent.pointerUp(canvas, { clientX: x + 7, clientY: y - 5, pointerId: 1, isPrimary: true });
        expectFinite(container);
      }
      for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-', '-']) {
        fireEvent.keyDown(canvas, { key });
        expectFinite(container);
      }
    }
    if (container.querySelector('canvas')) expect(callsMade()).toBeGreaterThan(before);
    expect(complaints()).toEqual([]);
  }, 60_000);
});
