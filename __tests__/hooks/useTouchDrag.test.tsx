import { act, fireEvent, render } from '@testing-library/react';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useHoldTouch, useTouchAsMouse, type TouchDragStart } from '@/hooks/useTouchDrag';

/** A touch event at client coordinates. Returns whether the page was stopped from scrolling. */
function touch(el: Element, type: 'start' | 'move' | 'end' | 'cancel', ...points: [number, number][]) {
  const e = new Event(`touch${type}`, { bubbles: true, cancelable: true });
  Object.assign(e, { touches: points.map(([clientX, clientY], identifier) => ({ clientX, clientY, identifier, target: el })) });
  act(() => {
    el.dispatchEvent(e);
  });
  return e.defaultPrevented;
}

const near = (x: number, y: number) => Math.hypot(x - 100, y - 100) < 8;

/** A handle at (100, 100) that starts a drag, with everything the handlers hear written to `log`. */
function Surface({ log, mode }: { log: (entry: string) => void; mode: 'held' | 'grabs' | 'sideways' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);
  const start: TouchDragStart =
    mode === 'held' ? { held: () => dragging } : mode === 'grabs' ? { grabs: ({ clientX, clientY }) => near(clientX, clientY) } : { sideways: true };
  useTouchAsMouse(ref, start);
  return (
    <canvas
      ref={ref}
      onMouseDown={(e) => {
        if (mode === 'held' && !near(e.clientX, e.clientY)) return;
        log('down');
        setDragging(true);
      }}
      onMouseMove={(e) => dragging && log(`move ${e.clientX},${e.clientY}`)}
      onMouseUp={() => {
        log('up');
        setDragging(false);
      }}
      onMouseLeave={() => {
        log('leave');
        setDragging(false);
      }}
      onClick={() => log('click')}
    />
  );
}

function setup(mode: 'held' | 'grabs' | 'sideways') {
  const log = vi.fn<(entry: string) => void>();
  const { container } = render(<Surface log={log} mode={mode} />);
  return { el: container.querySelector('canvas')!, heard: () => log.mock.calls.map(([entry]) => entry) };
}

describe('useTouchAsMouse', () => {
  it.each(['held', 'grabs'] as const)('%s: drags a handle with one finger, up and down too', (mode) => {
    const { el, heard } = setup(mode);
    expect(touch(el, 'start', [100, 100])).toBe(true);
    expect(touch(el, 'move', [100, 80])).toBe(true);
    expect(touch(el, 'move', [100, 40])).toBe(true);
    touch(el, 'end');
    expect(heard()).toEqual(['down', 'move 100,80', 'move 100,40', 'up']);
  });

  it.each(['held', 'grabs'] as const)('%s: picks up a handle a fingertip lands beside', (mode) => {
    const { el, heard } = setup(mode);
    expect(touch(el, 'start', [118, 100])).toBe(true);
    expect(heard()).toEqual(['down']);
  });

  it.each(['held', 'grabs'] as const)('%s: leaves a swipe that misses to the page', (mode) => {
    const { el, heard } = setup(mode);
    expect(touch(el, 'start', [200, 200])).toBe(false);
    expect(touch(el, 'move', [200, 120])).toBe(false);
    expect(touch(el, 'end')).toBe(false);
    expect(heard()).toEqual([]);
  });

  it('turns a tap on a handle into a click', () => {
    const { el, heard } = setup('held');
    touch(el, 'start', [100, 100]);
    touch(el, 'end');
    expect(heard()).toEqual(['down', 'up', 'click']);
  });

  it('sideways: drags from where the finger landed, and lets an upward swipe scroll', () => {
    const { el, heard } = setup('sideways');
    expect(touch(el, 'start', [10, 10])).toBe(false);
    expect(touch(el, 'move', [30, 14])).toBe(true);
    expect(touch(el, 'move', [30, 60])).toBe(true);
    touch(el, 'end');
    expect(heard()).toEqual(['down', 'move 30,14', 'move 30,60', 'up']);

    touch(el, 'start', [10, 10]);
    expect(touch(el, 'move', [12, 40])).toBe(false);
    expect(touch(el, 'move', [80, 40])).toBe(false);
    touch(el, 'end');
    expect(heard()).toHaveLength(4);
  });

  it('gives the drag up to a pinch, and when the browser cancels the touch', () => {
    const { el, heard } = setup('held');
    touch(el, 'start', [100, 100]);
    expect(touch(el, 'start', [100, 100], [200, 200])).toBe(false);
    expect(touch(el, 'move', [90, 90], [210, 210])).toBe(false);
    touch(el, 'end');
    expect(heard()).toEqual(['down', 'leave']);

    touch(el, 'start', [100, 100]);
    touch(el, 'cancel');
    expect(heard()).toEqual(['down', 'leave', 'down', 'leave']);
  });

  it('leaves the mouse alone', () => {
    const { el, heard } = setup('held');
    fireEvent.mouseDown(el, { clientX: 100, clientY: 100 });
    fireEvent.mouseMove(el, { clientX: 50, clientY: 60 });
    fireEvent.mouseUp(el);
    expect(heard()).toEqual(['down', 'move 50,60', 'up']);
  });
});

describe('useHoldTouch', () => {
  it('stops the page scrolling only while something is held, and never a pinch', () => {
    let held = false;
    function Chart() {
      const ref = useRef<SVGSVGElement>(null);
      useHoldTouch(ref, () => held);
      return (
        <svg ref={ref}>
          <circle r={5} />
        </svg>
      );
    }
    const { container } = render(<Chart />);
    const circle = container.querySelector('circle')!;
    expect(touch(circle, 'move', [0, 10])).toBe(false);
    held = true;
    expect(touch(circle, 'move', [0, 10])).toBe(true);
    expect(touch(circle, 'move', [0, 10], [50, 50])).toBe(false);
  });
});
