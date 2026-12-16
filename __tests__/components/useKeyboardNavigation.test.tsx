import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { shouldIgnoreKeyNav, useKeyboardNavigation } from '@/hooks/useKeyboardNavigation';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

function Lesson({ children }: { children?: React.ReactNode }) {
  useKeyboardNavigation('/module/previous', '/module/next');
  return <div>{children}</div>;
}

/** Press a key on `target` (focusing it first when it can take focus) and flush the deferred check. */
function press(target: Element, key: string, init: KeyboardEventInit = {}) {
  if (target instanceof HTMLElement && target !== document.body) target.focus();
  fireEvent.keyDown(target, { key, bubbles: true, ...init });
  vi.runAllTimers();
}

beforeEach(() => {
  vi.useFakeTimers();
  push.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('arrow-key lesson navigation', () => {
  it('moves to the next and previous lesson from the page body', () => {
    render(<Lesson><p>Plain text</p></Lesson>);
    press(document.body, 'ArrowRight');
    expect(push).toHaveBeenLastCalledWith('/module/next');
    press(screen.getByText('Plain text'), 'ArrowLeft');
    expect(push).toHaveBeenLastCalledWith('/module/previous');
    expect(push).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a focused button', <button key="b">Structure 14</button>],
    ['a range input', <input key="r" type="range" aria-label="n" />],
    ['a role=slider div', <div key="s" role="slider" aria-label="Date" aria-valuenow={1} tabIndex={0} />],
    ['a focusable canvas', <canvas key="c" tabIndex={0} aria-label="Scene" />],
    ['an element inside [data-keyboard-scope]', <div key="k" data-keyboard-scope><span>Inside</span></div>],
  ])('leaves the arrows to %s', (_, element) => {
    render(<Lesson>{element}</Lesson>);
    const target =
      screen.queryByRole('button') ??
      screen.queryByRole('slider') ??
      screen.queryByLabelText('Scene') ??
      screen.getByText('Inside');
    press(target, 'ArrowRight');
    press(target, 'ArrowLeft');
    expect(push).not.toHaveBeenCalled();
  });

  it('stays put once something else has handled the key', () => {
    render(<Lesson />);
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    event.preventDefault();
    document.body.dispatchEvent(event);
    vi.runAllTimers();
    expect(push).not.toHaveBeenCalled();
  });

  it('stays put when a window listener added later calls preventDefault', () => {
    render(<Lesson />);
    const game = (e: KeyboardEvent) => e.preventDefault();
    window.addEventListener('keydown', game);
    try {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      vi.runAllTimers();
    } finally {
      window.removeEventListener('keydown', game);
    }
    expect(push).not.toHaveBeenCalled();
  });

  it('ignores keys pressed while an IME is composing', () => {
    expect(shouldIgnoreKeyNav(new KeyboardEvent('keydown', { key: 'ArrowRight', isComposing: true }))).toBe(true);
    expect(shouldIgnoreKeyNav(new KeyboardEvent('keydown', { key: 'ArrowRight' }))).toBe(false);
  });

  it.each(['metaKey', 'ctrlKey', 'altKey', 'shiftKey'])('ignores %s + arrow', (modifier) => {
    render(<Lesson />);
    press(document.body, 'ArrowRight', { [modifier]: true });
    press(document.body, 'ArrowLeft', { [modifier]: true });
    expect(push).not.toHaveBeenCalled();
  });
});
