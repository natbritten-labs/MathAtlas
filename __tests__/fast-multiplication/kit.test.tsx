// @vitest-environment jsdom
import React, { act, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DragArea, compact, useFirstSight } from '@/components/FastMultiplication/shared/Kit';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const mount = (node: React.ReactNode) => {
  const el = document.body.appendChild(document.createElement('div'));
  act(() => createRoot(el).render(<React.StrictMode>{node}</React.StrictMode>));
  return el;
};
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('short counts', () => {
  it('stay short at every size', () => {
    expect(compact(2048)).toBe('2,048');
    expect(compact(2_810_000)).toBe('2.81M');
    expect(compact(1e18)).toBe('1.0×10¹⁸');
    for (let k = 0; k <= 30; k++) expect(compact(3.21 * 10 ** k).length).toBeLessThanOrEqual(9);
  });
});

describe('dragging with a finger', () => {
  const move = (target: Element) => {
    const e = new Event('touchmove', { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'touches', { value: [{}] });
    target.dispatchEvent(e);
    return e.defaultPrevented;
  };
  it('holds the page still only when the touch starts on something to drag', () => {
    const el = mount(<DragArea><svg><g data-grab=""><circle /></g><rect /></svg></DragArea>);
    expect(move(el.querySelector('circle')!)).toBe(true);
    expect(move(el.querySelector('rect')!)).toBe(false);
  });
});

describe('the first sighting', () => {
  it('waits until the element is on screen, then begins once', () => {
    const live = new Set<(e: { isIntersecting: boolean }[]) => void>();
    vi.stubGlobal('IntersectionObserver', class {
      constructor(private cb: (e: { isIntersecting: boolean }[]) => void) {}
      observe() { live.add(this.cb); }
      disconnect() { live.delete(this.cb); }
    });
    const begin = vi.fn();
    const Probe = () => {
      const ref = useRef<HTMLDivElement>(null);
      useFirstSight(ref, begin);
      return <div ref={ref} />;
    };
    mount(<Probe />);
    [...live].forEach((cb) => cb([{ isIntersecting: false }]));
    expect(begin).not.toHaveBeenCalled();
    [...live].forEach((cb) => cb([{ isIntersecting: true }]));
    expect(begin).toHaveBeenCalledTimes(1);
    expect(live.size).toBe(0);
  });
});
