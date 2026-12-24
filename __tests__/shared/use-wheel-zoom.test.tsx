import React, { useRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeWheelDelta, panZoomKey, useWheelZoom, type WheelZoomHandler } from '@/hooks/useWheelZoom';
import { MandelbrotExplorer } from '@/components/Fractals/Mandelbrot/MandelbrotExplorer';
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

function LessonWithExplorer() {
  useKeyboardNavigation('/fractals/previous', '/fractals/next');
  return <MandelbrotExplorer />;
}

function Zoomable({ onZoom, pinch }: { onZoom: WheelZoomHandler; pinch?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useWheelZoom(ref, onZoom, { pinch });
  return (
    <div>
      <div data-testid="zoomable" ref={ref} />
      <div data-testid="outside" />
    </div>
  );
}

function wheel(el: Element, init: WheelEventInit) {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  return event;
}

describe('useWheelZoom', () => {
  afterEach(() => vi.restoreAllMocks());

  it('cancels the wheel event when the zoom changes', () => {
    const onZoom = vi.fn(() => true);
    render(<Zoomable onZoom={onZoom} />);
    const event = wheel(screen.getByTestId('zoomable'), { deltaY: -100 });
    expect(event.defaultPrevented).toBe(true);
    expect(onZoom).toHaveBeenCalledTimes(1);
    const arg = onZoom.mock.calls[0] as unknown as [{ factor: number; pinch: boolean }];
    expect(arg[0].factor).toBeGreaterThan(1);
    expect(arg[0].pinch).toBe(false);
  });

  it('lets the page scroll when the zoom is at its limit', () => {
    const onZoom = vi.fn(() => false);
    render(<Zoomable onZoom={onZoom} />);
    const event = wheel(screen.getByTestId('zoomable'), { deltaY: 100 });
    expect(onZoom).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(false);
  });

  it('cancels a ctrl+wheel pinch, even at the limit', () => {
    const onZoom = vi.fn(() => false);
    render(<Zoomable onZoom={onZoom} />);
    const event = wheel(screen.getByTestId('zoomable'), { deltaY: -3, ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    const arg = onZoom.mock.calls[0] as unknown as [{ pinch: boolean }];
    expect(arg[0].pinch).toBe(true);
  });

  it('leaves pinches to the browser when pinch is off', () => {
    const onZoom = vi.fn(() => true);
    render(<Zoomable onZoom={onZoom} pinch={false} />);
    const event = wheel(screen.getByTestId('zoomable'), { deltaY: -3, ctrlKey: true });
    expect(event.defaultPrevented).toBe(false);
    expect(onZoom).not.toHaveBeenCalled();
  });

  it('ignores horizontal swipes', () => {
    const onZoom = vi.fn(() => true);
    render(<Zoomable onZoom={onZoom} />);
    const event = wheel(screen.getByTestId('zoomable'), { deltaX: 40, deltaY: 5 });
    expect(event.defaultPrevented).toBe(false);
    expect(onZoom).not.toHaveBeenCalled();
  });

  it('scrolls on when the wheel event continues a page scroll', () => {
    const onZoom = vi.fn(() => true);
    render(<Zoomable onZoom={onZoom} />);
    wheel(screen.getByTestId('outside'), { deltaY: 100 });
    const event = wheel(screen.getByTestId('zoomable'), { deltaY: 100 });
    expect(event.defaultPrevented).toBe(false);
    expect(onZoom).not.toHaveBeenCalled();
  });

  it('ignores wheel events it cannot cancel', () => {
    const onZoom = vi.fn(() => true);
    render(<Zoomable onZoom={onZoom} />);
    wheel(screen.getByTestId('zoomable'), { deltaY: -100, cancelable: false });
    expect(onZoom).not.toHaveBeenCalled();
  });

  it('removes its listeners on unmount', () => {
    const onZoom = vi.fn(() => true);
    const { unmount } = render(<Zoomable onZoom={onZoom} />);
    const el = screen.getByTestId('zoomable');
    const removeEl = vi.spyOn(el, 'removeEventListener');
    const removeWindow = vi.spyOn(window, 'removeEventListener');
    unmount();
    expect(removeEl).toHaveBeenCalledWith('wheel', expect.any(Function));
    expect(removeWindow).toHaveBeenCalledWith('wheel', expect.any(Function), { capture: true });
    const event = wheel(el, { deltaY: -100 });
    expect(event.defaultPrevented).toBe(false);
    expect(onZoom).not.toHaveBeenCalled();
  });

  it('normalises line and page deltas to clamped pixels', () => {
    expect(normalizeWheelDelta(3, 1, 500)).toBe(48);
    expect(normalizeWheelDelta(-1, 2, 500)).toBe(-150);
    expect(normalizeWheelDelta(4, 0, 500)).toBe(4);
  });

  it('maps keys to pan and zoom, ignoring modified keys', () => {
    const keys = { altKey: false, ctrlKey: false, metaKey: false };
    expect(panZoomKey({ ...keys, key: '=' })).toEqual({ zoom: 1 });
    expect(panZoomKey({ ...keys, key: '-' })).toEqual({ zoom: -1 });
    expect(panZoomKey({ ...keys, key: 'ArrowUp' })).toEqual({ pan: [0, 1] });
    expect(panZoomKey({ ...keys, key: 'ArrowLeft', metaKey: true })).toBeNull();
    expect(panZoomKey({ ...keys, key: 'a' })).toBeNull();
  });
});

describe('MandelbrotExplorer keyboard and wheel', () => {
  // jsdom has no WebGL; the explorer logs and skips rendering.
  afterEach(() => vi.restoreAllMocks());

  function setup() {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<MandelbrotExplorer />);
    return screen.getByRole('application', { name: 'Mandelbrot set explorer' });
  }

  it('is focusable and sits in a keyboard scope', () => {
    const canvas = setup();
    expect(canvas).toHaveAttribute('tabindex', '0');
    expect(canvas.closest('[data-keyboard-scope]')).not.toBeNull();
  });

  it('zooms with + and - and pans with the arrow keys', () => {
    const canvas = setup();
    expect(screen.getByText('Magnified 1×')).toBeInTheDocument();

    expect(fireEvent.keyDown(canvas, { key: '+' })).toBe(false);
    expect(screen.getByText('Magnified 1.25×')).toBeInTheDocument();
    fireEvent.keyDown(canvas, { key: '-' });
    expect(screen.getByText('Magnified 1×')).toBeInTheDocument();

    // A tenth of the view, which is 3.5 units wide.
    expect(fireEvent.keyDown(canvas, { key: 'ArrowRight' })).toBe(false);
    expect(screen.getByText(/^Centre: \(−0\.150*, 0\.0+\)$/)).toBeInTheDocument();
    fireEvent.keyDown(canvas, { key: 'ArrowUp' });
    expect(screen.getByText(/^Centre: \(−0\.150*, 0\.250*\)$/)).toBeInTheDocument();

    // Other keys are left alone.
    expect(fireEvent.keyDown(canvas, { key: 'Tab' })).toBe(true);
  });

  it('keeps handled keys from reaching window listeners', () => {
    const canvas = setup();
    const onWindowKey = vi.fn();
    window.addEventListener('keydown', onWindowKey);
    try {
      canvas.focus();
      fireEvent.keyDown(canvas, { key: 'ArrowRight' });
      fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
      fireEvent.keyDown(canvas, { key: 'ArrowRight' });
      fireEvent.keyDown(canvas, { key: '+' });
      expect(onWindowKey).not.toHaveBeenCalled();
      expect(screen.getByText('Magnified 1.25×')).toBeInTheDocument();
      expect(screen.getByText(/^Centre: \(−0\.150*, 0\.0+\)$/)).toBeInTheDocument();

      // Unhandled keys and browser shortcuts still bubble.
      fireEvent.keyDown(canvas, { key: 'Tab' });
      fireEvent.keyDown(canvas, { key: 'ArrowRight', metaKey: true });
      expect(onWindowKey).toHaveBeenCalledTimes(2);
    } finally {
      window.removeEventListener('keydown', onWindowKey);
    }
  });

  it('does not trigger lesson navigation from the focused canvas', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    push.mockClear();
    render(<LessonWithExplorer />);
    const canvas = screen.getByRole('application', { name: 'Mandelbrot set explorer' });
    canvas.focus();
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
    // The navigation hook decides a tick later.
    await new Promise((r) => setTimeout(r, 10));
    expect(push).not.toHaveBeenCalled();

    // With focus back on the page, the arrows still change lesson.
    canvas.blur();
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/fractals/next'));
  });

  it('cancels the wheel while zooming and releases it at the minimum zoom', () => {
    const canvas = setup();
    let event!: WheelEvent;
    act(() => {
      event = wheel(canvas, { deltaY: -100 });
    });
    expect(event.defaultPrevented).toBe(true);
    expect(screen.queryByText('Magnified 1×')).toBeNull();

    // Zoom out to the widest view, then one more scroll down reaches the page.
    act(() => {
      for (let i = 0; i < 40; i++) wheel(canvas, { deltaY: 100 });
    });
    expect(screen.getByText('Magnified 0.438×')).toBeInTheDocument();
    act(() => {
      event = wheel(canvas, { deltaY: 100 });
    });
    expect(event.defaultPrevented).toBe(false);
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  });
});
